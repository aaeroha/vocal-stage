import * as THREE from 'three';
const U_SEGMENTS = 28;
const V_SEGMENTS = 12;
/**
 * Generates watertight parametric 3D Upper and Lower Lip geometries registered
 * directly on BodyParts3D teeth/maxilla/mandible coordinates.
 * Upper and Lower lips share exact cheek-corner commissure anchors (`±wHalf`)
 * so wide vowel opening ("А") and lip protrusion ("О / У" трубочка) remain continuous.
 */
export function createArticulatedLipGeometries() {
    const buildEmptyRingGeo = () => {
        const vertCount = (U_SEGMENTS + 1) * (V_SEGMENTS + 1);
        const pos = new Float32Array(vertCount * 3);
        const norm = new Float32Array(vertCount * 3);
        const indices = [];
        for (let u = 0; u < U_SEGMENTS; u++) {
            for (let v = 0; v < V_SEGMENTS; v++) {
                const a = u * (V_SEGMENTS + 1) + v;
                const b = (u + 1) * (V_SEGMENTS + 1) + v;
                const c = (u + 1) * (V_SEGMENTS + 1) + (v + 1);
                const d = u * (V_SEGMENTS + 1) + (v + 1);
                indices.push(a, b, d);
                indices.push(b, c, d);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
        geo.setIndex(indices);
        return geo;
    };
    const upperGeo = buildEmptyRingGeo();
    const lowerGeo = buildEmptyRingGeo();
    const tmjY = 0.96;
    const tmjZ = 1.04;
    const rotTMJ = (y, z, angle) => {
        const dy = y - tmjY;
        const dz = z - tmjZ;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        return [tmjY + dy * c - dz * s, tmjZ + dy * s + dz * c];
    };
    const writeTube = (geo, evalCenterAndRadius) => {
        const posAttr = geo.getAttribute('position');
        const arr = posAttr.array;
        let ptr = 0;
        for (let iu = 0; iu <= U_SEGMENTS; iu++) {
            const t = iu / U_SEGMENTS;
            const cur = evalCenterAndRadius(t);
            const tNext = Math.min(1, t + 0.01);
            const tPrev = Math.max(0, t - 0.01);
            const pN = evalCenterAndRadius(tNext);
            const pP = evalCenterAndRadius(tPrev);
            // Compute stable Frenet frame along lip arch (tangent -> roughly X, up -> Y, forward -> Z)
            let tx = pN.x - pP.x;
            let ty = pN.y - pP.y;
            let tz = pN.z - pP.z;
            const tLen = Math.hypot(tx, ty, tz) || 1;
            tx /= tLen;
            ty /= tLen;
            tz /= tLen;
            // Cross with approximate upward vector (0,1,0) to obtain outward normal (nx,ny,nz)
            let nx = ty * 0 - tz * 1;
            let ny = tz * 0 - tx * 0;
            let nz = tx * 1 - ty * 0;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen;
            ny /= nLen;
            nz /= nLen;
            // Binormal (approximate vertical cross-section axis)
            const bx = ny * tz - nz * ty;
            const by = nz * tx - nx * tz;
            const bz = nx * ty - ny * tx;
            for (let iv = 0; iv <= V_SEGMENTS; iv++) {
                const phi = (iv / V_SEGMENTS) * Math.PI * 2;
                const cPhi = Math.cos(phi);
                const sPhi = Math.sin(phi);
                arr[ptr++] = cur.x + nx * (cPhi * cur.rz) + bx * (sPhi * cur.ry);
                arr[ptr++] = cur.y + ny * (cPhi * cur.rz) + by * (sPhi * cur.ry);
                arr[ptr++] = cur.z + nz * (cPhi * cur.rz) + bz * (sPhi * cur.ry);
            }
        }
        posAttr.needsUpdate = true;
        geo.computeVertexNormals();
    };
    let lastKey = '';
    const update = (jawAngle, lipRound, consClose) => {
        const key = `${jawAngle.toFixed(4)}_${lipRound.toFixed(3)}_${consClose.toFixed(3)}`;
        if (key === lastKey)
            return;
        lastKey = key;
        const posRound = Math.max(0, lipRound);
        const smileSpread = Math.max(0, -lipRound);
        // Shrink horizontal span strongly (>20% narrower vs prior) & boost forward circular pucker on О/У
        const wHalf = 0.252 - posRound * 0.095 + smileSpread * 0.024;
        const effJaw = jawAngle * (1 - consClose * 0.86);
        // Corners follow partial jaw descent & pull forward smoothly with rounding
        const [cornerY, cornerZ] = rotTMJ(0.563, 1.735 + posRound * 0.038, effJaw * 0.36);
        // Midline upper & lower lip crests anchored 1:1 on open Skin_body mouth rim with pronounced round O/U aperture
        const upMidY = 0.586 - consClose * 0.016 + posRound * 0.024;
        const upMidZ = 1.868 + posRound * 0.118;
        const [lowBaseY, lowBaseZ] = rotTMJ(0.542, 1.864, effJaw * 1.0);
        const lowMidY = lowBaseY + consClose * (0.562 - lowBaseY) * 0.85 - posRound * 0.02;
        const lowMidZ = lowBaseZ + posRound * 0.122;
        writeTube(upperGeo, (t) => {
            const x = -wHalf * Math.cos(Math.PI * t);
            const arch = Math.sin(Math.PI * t);
            const cupid = Math.pow(arch, 1 - posRound * 0.28) * (1 - 0.1 * Math.cos(2 * Math.PI * t));
            const y = cornerY + (upMidY - cornerY) * cupid;
            const z = cornerZ + (upMidZ - cornerZ) * Math.pow(arch, 0.82);
            const ry = 0.016 + (0.022 + posRound * 0.008) * Math.pow(arch, 0.68);
            const rz = 0.016 + (0.019 + posRound * 0.008) * Math.pow(arch, 0.68);
            return { x, y, z, ry, rz };
        });
        writeTube(lowerGeo, (t) => {
            const x = -wHalf * Math.cos(Math.PI * t);
            const arch = Math.sin(Math.PI * t);
            const y = cornerY + (lowMidY - cornerY) * Math.pow(arch, 0.72 - posRound * 0.18);
            const z = cornerZ + (lowMidZ - cornerZ) * Math.pow(arch, 0.8);
            const ry = 0.016 + (0.024 + posRound * 0.009) * Math.pow(arch, 0.7);
            const rz = 0.016 + (0.02 + posRound * 0.009) * Math.pow(arch, 0.7);
            return { x, y, z, ry, rz };
        });
    };
    update(0.22, 0, 0);
    return { upperGeo, lowerGeo, update };
}
