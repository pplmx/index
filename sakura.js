/* yoooo.fun sakura scene: original WebGL renderer, lazy loaded and guarded. */
(function () {
"use strict";
const SHADERS = {
  "sakura_point_vsh": "uniform mat4 uProjection;\n    uniform mat4 uModelview;\n    uniform vec3 uResolution;\n    uniform vec3 uOffset;\n    uniform vec3 uDOF;  //x:focus distance, y:focus radius, z:max radius\n    uniform vec3 uFade; //x:start distance, y:half distance, z:near fade start\n\n    attribute vec3 aPosition;\n    attribute vec3 aEuler;\n    attribute vec2 aMisc; //x:size, y:fade\n\n    varying vec3 pposition;\n    varying float psize;\n    varying float palpha;\n    varying float pdist;\n\n    //varying mat3 rotMat;\n    varying vec3 normX;\n    varying vec3 normY;\n    varying vec3 normZ;\n    varying vec3 normal;\n\n    varying float diffuse;\n    varying float specular;\n    varying float rstop;\n    varying float distancefade;\n\n    void main(void) {\n        // Projection is based on vertical angle\n        vec4 pos = uModelview * vec4(aPosition + uOffset, 1.0);\n        gl_Position = uProjection * pos;\n        gl_PointSize = aMisc.x * uProjection[1][1] / -pos.z * uResolution.y * 0.5;\n\n        pposition = pos.xyz;\n        psize = aMisc.x;\n        pdist = length(pos.xyz);\n        palpha = smoothstep(0.0, 1.0, (pdist - 0.1) / uFade.z);\n\n        vec3 elrsn = sin(aEuler);\n        vec3 elrcs = cos(aEuler);\n        mat3 rotx = mat3(\n            1.0, 0.0, 0.0,\n            0.0, elrcs.x, elrsn.x,\n            0.0, -elrsn.x, elrcs.x\n        );\n        mat3 roty = mat3(\n            elrcs.y, 0.0, -elrsn.y,\n            0.0, 1.0, 0.0,\n            elrsn.y, 0.0, elrcs.y\n        );\n        mat3 rotz = mat3(\n            elrcs.z, elrsn.z, 0.0,\n            -elrsn.z, elrcs.z, 0.0,\n            0.0, 0.0, 1.0\n        );\n        mat3 rotmat = rotx * roty * rotz;\n        normal = rotmat[2];\n\n        mat3 trrotm = mat3(\n            rotmat[0][0], rotmat[1][0], rotmat[2][0],\n            rotmat[0][1], rotmat[1][1], rotmat[2][1],\n            rotmat[0][2], rotmat[1][2], rotmat[2][2]\n        );\n        normX = trrotm[0];\n        normY = trrotm[1];\n        normZ = trrotm[2];\n\n        const vec3 lit = vec3(0.6917144638660746, 0.6917144638660746, -0.20751433915982237);\n\n        float tmpdfs = dot(lit, normal);\n        if(tmpdfs < 0.0) {\n            normal = -normal;\n            tmpdfs = dot(lit, normal);\n        }\n        diffuse = 0.4 + tmpdfs;\n\n        vec3 eyev = normalize(-pos.xyz);\n        if(dot(eyev, normal) > 0.0) {\n            vec3 hv = normalize(eyev + lit);\n            specular = pow(max(dot(hv, normal), 0.0), 20.0);\n        }\n        else {\n            specular = 0.0;\n        }\n\n        rstop = clamp((abs(pdist - uDOF.x) - uDOF.y) / uDOF.z, 0.0, 1.0);\n        rstop = pow(rstop, 0.5);\n        //-0.69315 = ln(0.5)\n        distancefade = min(1.0, exp((uFade.x - pdist) * 0.69315 / uFade.y));\n    }\n",
  "sakura_point_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n\n    uniform vec3 uDOF;  //x:focus distance, y:focus radius, z:max radius\n    uniform vec3 uFade; //x:start distance, y:half distance, z:near fade start\n\n    const vec3 fadeCol = vec3(0.08, 0.03, 0.06);\n\n    varying vec3 pposition;\n    varying float psize;\n    varying float palpha;\n    varying float pdist;\n\n    //varying mat3 rotMat;\n    varying vec3 normX;\n    varying vec3 normY;\n    varying vec3 normZ;\n    varying vec3 normal;\n\n    varying float diffuse;\n    varying float specular;\n    varying float rstop;\n    varying float distancefade;\n\n    float ellipse(vec2 p, vec2 o, vec2 r) {\n        vec2 lp = (p - o) / r;\n        return length(lp) - 1.0;\n    }\n\n    void main(void) {\n        vec3 p = vec3(gl_PointCoord - vec2(0.5, 0.5), 0.0) * 2.0;\n        vec3 d = vec3(0.0, 0.0, -1.0);\n        float nd = normZ.z; //dot(-normZ, d);\n        if(abs(nd) < 0.0001) discard;\n\n        float np = dot(normZ, p);\n        vec3 tp = p + d * np / nd;\n        vec2 coord = vec2(dot(normX, tp), dot(normY, tp));\n\n        //angle = 15 degree\n        const float flwrsn = 0.258819045102521;\n        const float flwrcs = 0.965925826289068;\n        mat2 flwrm = mat2(flwrcs, -flwrsn, flwrsn, flwrcs);\n        vec2 flwrp = vec2(abs(coord.x), coord.y) * flwrm;\n\n        float r;\n        if(flwrp.x < 0.0) {\n            r = ellipse(flwrp, vec2(0.065, 0.024) * 0.5, vec2(0.36, 0.96) * 0.5);\n        }\n        else {\n            r = ellipse(flwrp, vec2(0.065, 0.024) * 0.5, vec2(0.58, 0.96) * 0.5);\n        }\n\n        if(r > rstop) discard;\n\n        vec3 col = mix(vec3(1.0, 0.8, 0.75), vec3(1.0, 0.9, 0.87), r);\n        float grady = mix(0.0, 1.0, pow(coord.y * 0.5 + 0.5, 0.35));\n        col *= vec3(1.0, grady, grady);\n        col *= mix(0.8, 1.0, pow(abs(coord.x), 0.3));\n        col = col * diffuse + specular;\n\n        col = mix(fadeCol, col, distancefade);\n\n        float alpha = (rstop > 0.001)? (0.5 - r / (rstop * 2.0)) : 1.0;\n        alpha = smoothstep(0.0, 1.0, alpha) * palpha;\n\n        gl_FragColor = vec4(col * 0.5, alpha);\n    }\n",
  "fx_common_vsh": "uniform vec3 uResolution;\n    attribute vec2 aPosition;\n\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n\n    void main(void) {\n        gl_Position = vec4(aPosition, 0.0, 1.0);\n        texCoord = aPosition.xy * 0.5 + vec2(0.5, 0.5);\n        screenCoord = aPosition.xy * vec2(uResolution.z, 1.0);\n    }\n",
  "bg_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n\n    uniform vec2 uTimes;\n\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n\n    void main(void) {\n        vec3 col;\n        float c;\n        vec2 tmpv = texCoord * vec2(0.8, 1.0) - vec2(0.95, 1.0);\n        c = exp(-pow(length(tmpv) * 1.8, 2.0));\n        col = mix(vec3(0.02, 0.0, 0.03), vec3(0.96, 0.98, 1.0) * 1.5, c);\n        gl_FragColor = vec4(col * 0.5, 1.0);\n    }\n",
  "fx_brightbuf_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n    uniform sampler2D uSrc;\n    uniform vec2 uDelta;\n\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n\n    void main(void) {\n        vec4 col = texture2D(uSrc, texCoord);\n        gl_FragColor = vec4(col.rgb * 2.0 - vec3(0.5), 1.0);\n    }\n",
  "fx_dirblur_r4_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n    uniform sampler2D uSrc;\n    uniform vec2 uDelta;\n    uniform vec4 uBlurDir; //dir(x, y), stride(z, w)\n\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n\n    void main(void) {\n        vec4 col = texture2D(uSrc, texCoord);\n        col = col + texture2D(uSrc, texCoord + uBlurDir.xy * uDelta);\n        col = col + texture2D(uSrc, texCoord - uBlurDir.xy * uDelta);\n        col = col + texture2D(uSrc, texCoord + (uBlurDir.xy + uBlurDir.zw) * uDelta);\n        col = col + texture2D(uSrc, texCoord - (uBlurDir.xy + uBlurDir.zw) * uDelta);\n        gl_FragColor = col / 5.0;\n    }\n",
  "fx_common_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n    uniform sampler2D uSrc;\n    uniform vec2 uDelta;\n\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n\n    void main(void) {\n        gl_FragColor = texture2D(uSrc, texCoord);\n    }\n",
  "pp_final_vsh": "uniform vec3 uResolution;\n    attribute vec2 aPosition;\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n    void main(void) {\n        gl_Position = vec4(aPosition, 0.0, 1.0);\n        texCoord = aPosition.xy * 0.5 + vec2(0.5, 0.5);\n        screenCoord = aPosition.xy * vec2(uResolution.z, 1.0);\n    }\n",
  "pp_final_fsh": "#ifdef GL_ES\n    //precision mediump float;\n    precision highp float;\n    #endif\n    uniform sampler2D uSrc;\n    uniform sampler2D uBloom;\n    uniform vec2 uDelta;\n    varying vec2 texCoord;\n    varying vec2 screenCoord;\n    void main(void) {\n        vec4 srccol = texture2D(uSrc, texCoord) * 2.0;\n        vec4 bloomcol = texture2D(uBloom, texCoord);\n        vec4 col;\n        col = srccol + bloomcol * (vec4(1.0) + srccol);\n        col *= smoothstep(1.0, 0.0, pow(length((texCoord - vec2(0.5)) * 2.0), 1.2) * 0.5);\n        col = pow(col, vec4(0.45454545454545)); //(1.0 / 2.2)\n\n        gl_FragColor = vec4(col.rgb, 1.0);\n        gl_FragColor.a = 1.0;\n    }\n"
};
// Utilities
    let Vector3 = {};
    let Matrix44 = {};
    Vector3.create = function (x, y, z) {
        return {'x': x, 'y': y, 'z': z};
    };
    Vector3.dot = function (v0, v1) {
        return v0.x * v1.x + v0.y * v1.y + v0.z * v1.z;
    };
    Vector3.cross = function (v, v0, v1) {
        v.x = v0.y * v1.z - v0.z * v1.y;
        v.y = v0.z * v1.x - v0.x * v1.z;
        v.z = v0.x * v1.y - v0.y * v1.x;
    };
    Vector3.normalize = function (v) {
        let l = v.x * v.x + v.y * v.y + v.z * v.z;
        if (l > 0.00001) {
            l = 1.0 / Math.sqrt(l);
            v.x *= l;
            v.y *= l;
            v.z *= l;
        }
    };
    Vector3.arrayForm = function (v) {
        if (v.array) {
            v.array[0] = v.x;
            v.array[1] = v.y;
            v.array[2] = v.z;
        } else {
            v.array = new Float32Array([v.x, v.y, v.z]);
        }
        return v.array;
    };
    Matrix44.createIdentity = function () {
        return new Float32Array([1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]);
    };
    Matrix44.loadProjection = function (m, aspect, vdeg, near, far) {
        let h = near * Math.tan(vdeg * Math.PI / 180.0 * 0.5) * 2.0;
        let w = h * aspect;

        m[0] = 2.0 * near / w;
        m[1] = 0.0;
        m[2] = 0.0;
        m[3] = 0.0;

        m[4] = 0.0;
        m[5] = 2.0 * near / h;
        m[6] = 0.0;
        m[7] = 0.0;

        m[8] = 0.0;
        m[9] = 0.0;
        m[10] = -(far + near) / (far - near);
        m[11] = -1.0;

        m[12] = 0.0;
        m[13] = 0.0;
        m[14] = -2.0 * far * near / (far - near);
        m[15] = 0.0;
    };
    Matrix44.loadLookAt = function (m, vpos, vlook, vup) {
        let fx = vpos.x - vlook.x;
        let fy = vpos.y - vlook.y;
        let fz = vpos.z - vlook.z;
        let len = fx * fx + fy * fy + fz * fz;
        if (len > 0.00001) {
            len = 1.0 / Math.sqrt(len);
            fx *= len;
            fy *= len;
            fz *= len;
        }
        let sx = vup.y * fz - vup.z * fy;
        let sy = vup.z * fx - vup.x * fz;
        let sz = vup.x * fy - vup.y * fx;
        len = sx * sx + sy * sy + sz * sz;
        if (len > 0.00001) {
            len = 1.0 / Math.sqrt(len);
            sx *= len;
            sy *= len;
            sz *= len;
        }
        let tx = fy * sz - fz * sy;
        let ty = fz * sx - fx * sz;
        let tz = fx * sy - fy * sx;
        len = tx * tx + ty * ty + tz * tz;
        if (len > 0.00001) {
            len = 1.0 / Math.sqrt(len);
            tx *= len;
            ty *= len;
            tz *= len;
        }

        m[0] = sx;
        m[1] = tx;
        m[2] = fx;
        m[3] = 0.0;

        m[4] = sy;
        m[5] = ty;
        m[6] = fy;
        m[7] = 0.0;

        m[8] = sz;
        m[9] = tz;
        m[10] = fz;
        m[11] = 0.0;

        m[12] = -(vpos.x * m[0] + vpos.y * m[4] + vpos.z * m[8]);
        m[13] = -(vpos.x * m[1] + vpos.y * m[5] + vpos.z * m[9]);
        m[14] = -(vpos.x * m[2] + vpos.y * m[6] + vpos.z * m[10]);
        m[15] = 1.0;
    };

    //
    let timeInfo = {
        'start': 0, 'prev': 0, // performance.now() milliseconds
        'delta': 0, 'elapsed': 0 // Number(sec)
    };
    const PI2 = Math.PI * 2.0;

    //
    let gl;
    let renderSpec = {
        'width': 0,
        'height': 0,
        'aspect': 1,
        'array': new Float32Array(3),
        'halfWidth': 0,
        'halfHeight': 0,
        'halfArray': new Float32Array(3)
        // and some render targets. see setViewport()
    };
    renderSpec.setSize = function (w, h) {
        renderSpec.width = w;
        renderSpec.height = h;
        renderSpec.aspect = renderSpec.width / renderSpec.height;
        renderSpec.array[0] = renderSpec.width;
        renderSpec.array[1] = renderSpec.height;
        renderSpec.array[2] = renderSpec.aspect;

        renderSpec.halfWidth = Math.floor(w / 2);
        renderSpec.halfHeight = Math.floor(h / 2);
        renderSpec.halfArray[0] = renderSpec.halfWidth;
        renderSpec.halfArray[1] = renderSpec.halfHeight;
        renderSpec.halfArray[2] = renderSpec.halfWidth / renderSpec.halfHeight;
    };

    function deleteRenderTarget(rt) {
        gl.deleteFramebuffer(rt.frameBuffer);
        if (rt.renderBuffer) gl.deleteRenderbuffer(rt.renderBuffer);
        gl.deleteTexture(rt.texture);
    }

    function createRenderTarget(w, h, withDepth) {
        let ret = {
            'width': w,
            'height': h,
            'sizeArray': new Float32Array([w, h, w / h]),
            'dtxArray': new Float32Array([1.0 / w, 1.0 / h])
        };
        ret.frameBuffer = gl.createFramebuffer();
        ret.texture = gl.createTexture();

        gl.bindTexture(gl.TEXTURE_2D, ret.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

        gl.bindFramebuffer(gl.FRAMEBUFFER, ret.frameBuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ret.texture, 0);

        if (withDepth) {
            ret.renderBuffer = gl.createRenderbuffer();
            gl.bindRenderbuffer(gl.RENDERBUFFER, ret.renderBuffer);
            gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ret.renderBuffer);
            gl.bindRenderbuffer(gl.RENDERBUFFER, null);
        }

        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);

        return ret;
    }

    function compileShader(shtype, shsrc) {
        let retsh = gl.createShader(shtype);

        gl.shaderSource(retsh, shsrc);
        gl.compileShader(retsh);

        if (!gl.getShaderParameter(retsh, gl.COMPILE_STATUS)) {
            let errlog = gl.getShaderInfoLog(retsh);
            gl.deleteShader(retsh);
            console.error(errlog);
            return null;
        }
        return retsh;
    }

    function createShader(vtxsrc, frgsrc, uniformlist, attrlist) {
        let vsh = compileShader(gl.VERTEX_SHADER, vtxsrc);
        let fsh = compileShader(gl.FRAGMENT_SHADER, frgsrc);

        if (vsh == null || fsh == null) {
            return null;
        }

        let prog = gl.createProgram();
        gl.attachShader(prog, vsh);
        gl.attachShader(prog, fsh);

        gl.deleteShader(vsh);
        gl.deleteShader(fsh);

        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            let errlog = gl.getProgramInfoLog(prog);
            console.error(errlog);
            return null;
        }

        if (uniformlist) {
            prog.uniforms = {};
            for (let i = 0; i < uniformlist.length; i++) {
                prog.uniforms[uniformlist[i]] = gl.getUniformLocation(prog, uniformlist[i]);
            }
        }

        if (attrlist) {
            prog.attributes = {};
            for (let i = 0; i < attrlist.length; i++) {
                let attr = attrlist[i];
                prog.attributes[attr] = gl.getAttribLocation(prog, attr);
            }
        }

        return prog;
    }

    function useShader(prog) {
        gl.useProgram(prog);
        for (let attr in prog.attributes) {
            gl.enableVertexAttribArray(prog.attributes[attr]);
        }
    }

    function unuseShader(prog) {
        for (let attr in prog.attributes) {
            gl.disableVertexAttribArray(prog.attributes[attr]);
        }
        gl.useProgram(null);
    }

    /////
    let projection = {
        'angle': 60,
        'nearfar': new Float32Array([0.1, 100.0]),
        'matrix': Matrix44.createIdentity()
    };
    let camera = {
        'position': Vector3.create(0, 0, 100),
        'lookat': Vector3.create(0, 0, 0),
        'up': Vector3.create(0, 1, 0),
        'dof': Vector3.create(10.0, 4.0, 8.0),
        'matrix': Matrix44.createIdentity()
    };

    let pointFlower = {};
    let meshFlower = {};
    let sceneStandBy = false;

    let BlossomParticle = function () {
        this.velocity = new Array(3);
        this.rotation = new Array(3);
        this.position = new Array(3);
        this.euler = new Array(3);
        this.size = 1.0;
        this.alpha = 1.0;
        this.zkey = 0.0;
    };

    BlossomParticle.prototype.setVelocity = function (vx, vy, vz) {
        this.velocity[0] = vx;
        this.velocity[1] = vy;
        this.velocity[2] = vz;
    };

    BlossomParticle.prototype.setRotation = function (rx, ry, rz) {
        this.rotation[0] = rx;
        this.rotation[1] = ry;
        this.rotation[2] = rz;
    };

    BlossomParticle.prototype.setPosition = function (nx, ny, nz) {
        this.position[0] = nx;
        this.position[1] = ny;
        this.position[2] = nz;
    };

    BlossomParticle.prototype.setEulerAngles = function (rx, ry, rz) {
        this.euler[0] = rx;
        this.euler[1] = ry;
        this.euler[2] = rz;
    };

    BlossomParticle.prototype.setSize = function (s) {
        this.size = s;
    };

    BlossomParticle.prototype.update = function (dt, et) {
        this.position[0] += this.velocity[0] * dt;
        this.position[1] += this.velocity[1] * dt;
        this.position[2] += this.velocity[2] * dt;

        this.euler[0] += this.rotation[0] * dt;
        this.euler[1] += this.rotation[1] * dt;
        this.euler[2] += this.rotation[2] * dt;
    };

    function createPointFlowers() {
        let vtxsrc = SHADERS.sakura_point_vsh;
        let frgsrc = SHADERS.sakura_point_fsh;

        pointFlower.program = createShader(
            vtxsrc, frgsrc,
            ['uProjection', 'uModelview', 'uResolution', 'uOffset', 'uDOF', 'uFade'],
            ['aPosition', 'aEuler', 'aMisc']
        );

        useShader(pointFlower.program);
        pointFlower.offset = new Float32Array([0.0, 0.0, 0.0]);
        pointFlower.fader = Vector3.create(0.0, 10.0, 0.0);

        // paramerters: velocity[3], rotate[3]
        pointFlower.numFlowers = getParticleCount();
        pointFlower.particles = new Array(pointFlower.numFlowers);
        // vertex attributes {position[3], euler_xyz[3], size[1]}
        pointFlower.dataArray = new Float32Array(pointFlower.numFlowers * (3 + 3 + 2));
        pointFlower.positionArrayOffset = 0;
        pointFlower.eulerArrayOffset = pointFlower.numFlowers * 3;
        pointFlower.miscArrayOffset = pointFlower.numFlowers * 6;

        pointFlower.buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, pointFlower.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, pointFlower.dataArray, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);

        unuseShader(pointFlower.program);

        for (let i = 0; i < pointFlower.numFlowers; i++) {
            pointFlower.particles[i] = new BlossomParticle();
        }
    }

    function initPointFlowers() {
        //area
        pointFlower.area = Vector3.create(20.0, 20.0, 20.0);
        pointFlower.area.x = pointFlower.area.y * renderSpec.aspect;

        pointFlower.fader.x = 10.0; //env fade start
        pointFlower.fader.y = pointFlower.area.z; //env fade half
        pointFlower.fader.z = 0.1;  //near fade start

        //particles
        let tmpv3 = Vector3.create(0, 0, 0);
        let tmpv = 0;
        let symmetryrand = function () {
            return (Math.random() * 2.0 - 1.0);
        };
        for (let i = 0; i < pointFlower.numFlowers; i++) {
            let tmpprtcl = pointFlower.particles[i];

            //velocity
            tmpv3.x = symmetryrand() * 0.3 + 0.8;
            tmpv3.y = symmetryrand() * 0.2 - 1.0;
            tmpv3.z = symmetryrand() * 0.3 + 0.5;
            Vector3.normalize(tmpv3);
            tmpv = 2.0 + Math.random();
            tmpprtcl.setVelocity(tmpv3.x * tmpv, tmpv3.y * tmpv, tmpv3.z * tmpv);

            //rotation
            tmpprtcl.setRotation(
                symmetryrand() * PI2 * 0.5,
                symmetryrand() * PI2 * 0.5,
                symmetryrand() * PI2 * 0.5
            );

            //position
            tmpprtcl.setPosition(
                symmetryrand() * pointFlower.area.x,
                symmetryrand() * pointFlower.area.y,
                symmetryrand() * pointFlower.area.z
            );

            //euler
            tmpprtcl.setEulerAngles(
                Math.random() * Math.PI * 2.0,
                Math.random() * Math.PI * 2.0,
                Math.random() * Math.PI * 2.0
            );

            //size
            tmpprtcl.setSize(0.9 + Math.random() * 0.1);
        }
    }

    function repeatPosition(prt, cmp, limit) {
        if (Math.abs(prt.position[cmp]) - prt.size * 0.5 > limit) {
            if (prt.position[cmp] > 0) {
                prt.position[cmp] -= limit * 2.0;
            } else {
                prt.position[cmp] += limit * 2.0;
            }
        }
    }

    function repeatEuler(prt, cmp) {
        prt.euler[cmp] = prt.euler[cmp] % PI2;
        if (prt.euler[cmp] < 0.0) {
            prt.euler[cmp] += PI2;
        }
    }

    function compareDepth(p0, p1) {
        return p0.zkey - p1.zkey;
    }

    function renderPointFlowers() {
        //update
        let area = pointFlower.area;

        for (let i = 0; i < pointFlower.numFlowers; i++) {
            let prtcl = pointFlower.particles[i];
            prtcl.update(timeInfo.delta, timeInfo.elapsed);
            repeatPosition(prtcl, 0, area.x);
            repeatPosition(prtcl, 1, area.y);
            repeatPosition(prtcl, 2, area.z);
            repeatEuler(prtcl, 0);
            repeatEuler(prtcl, 1);
            repeatEuler(prtcl, 2);

            prtcl.zkey = (camera.matrix[2] * prtcl.position[0]
                + camera.matrix[6] * prtcl.position[1]
                + camera.matrix[10] * prtcl.position[2]
                + camera.matrix[14]);
        }

        // sort
        pointFlower.particles.sort(compareDepth);

        // update data
        let ipos = pointFlower.positionArrayOffset;
        let ieuler = pointFlower.eulerArrayOffset;
        let imisc = pointFlower.miscArrayOffset;
        for (let i = 0; i < pointFlower.numFlowers; i++) {
            let prtcl = pointFlower.particles[i];
            pointFlower.dataArray[ipos] = prtcl.position[0];
            pointFlower.dataArray[ipos + 1] = prtcl.position[1];
            pointFlower.dataArray[ipos + 2] = prtcl.position[2];
            ipos += 3;
            pointFlower.dataArray[ieuler] = prtcl.euler[0];
            pointFlower.dataArray[ieuler + 1] = prtcl.euler[1];
            pointFlower.dataArray[ieuler + 2] = prtcl.euler[2];
            ieuler += 3;
            pointFlower.dataArray[imisc] = prtcl.size;
            pointFlower.dataArray[imisc + 1] = 1.0;
            imisc += 2;
        }

        //draw
        gl.enable(gl.BLEND);
        //gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        let prog = pointFlower.program;
        useShader(prog);

        gl.uniformMatrix4fv(prog.uniforms.uProjection, false, projection.matrix);
        gl.uniformMatrix4fv(prog.uniforms.uModelview, false, camera.matrix);
        gl.uniform3fv(prog.uniforms.uResolution, renderSpec.array);
        gl.uniform3fv(prog.uniforms.uDOF, Vector3.arrayForm(camera.dof));
        gl.uniform3fv(prog.uniforms.uFade, Vector3.arrayForm(pointFlower.fader));

        gl.bindBuffer(gl.ARRAY_BUFFER, pointFlower.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, pointFlower.dataArray, gl.DYNAMIC_DRAW);

        gl.vertexAttribPointer(prog.attributes.aPosition, 3, gl.FLOAT, false, 0, pointFlower.positionArrayOffset * Float32Array.BYTES_PER_ELEMENT);
        gl.vertexAttribPointer(prog.attributes.aEuler, 3, gl.FLOAT, false, 0, pointFlower.eulerArrayOffset * Float32Array.BYTES_PER_ELEMENT);
        gl.vertexAttribPointer(prog.attributes.aMisc, 2, gl.FLOAT, false, 0, pointFlower.miscArrayOffset * Float32Array.BYTES_PER_ELEMENT);

        // doubler
        for (let i = 1; i < 2; i++) {
            let zpos = i * -2.0;
            pointFlower.offset[0] = pointFlower.area.x * -1.0;
            pointFlower.offset[1] = pointFlower.area.y * -1.0;
            pointFlower.offset[2] = pointFlower.area.z * zpos;
            gl.uniform3fv(prog.uniforms.uOffset, pointFlower.offset);
            gl.drawArrays(gl.POINT, 0, pointFlower.numFlowers);

            pointFlower.offset[0] = pointFlower.area.x * -1.0;
            pointFlower.offset[1] = pointFlower.area.y * 1.0;
            pointFlower.offset[2] = pointFlower.area.z * zpos;
            gl.uniform3fv(prog.uniforms.uOffset, pointFlower.offset);
            gl.drawArrays(gl.POINT, 0, pointFlower.numFlowers);

            pointFlower.offset[0] = pointFlower.area.x * 1.0;
            pointFlower.offset[1] = pointFlower.area.y * -1.0;
            pointFlower.offset[2] = pointFlower.area.z * zpos;
            gl.uniform3fv(prog.uniforms.uOffset, pointFlower.offset);
            gl.drawArrays(gl.POINT, 0, pointFlower.numFlowers);

            pointFlower.offset[0] = pointFlower.area.x * 1.0;
            pointFlower.offset[1] = pointFlower.area.y * 1.0;
            pointFlower.offset[2] = pointFlower.area.z * zpos;
            gl.uniform3fv(prog.uniforms.uOffset, pointFlower.offset);
            gl.drawArrays(gl.POINT, 0, pointFlower.numFlowers);
        }

        //main
        pointFlower.offset[0] = 0.0;
        pointFlower.offset[1] = 0.0;
        pointFlower.offset[2] = 0.0;
        gl.uniform3fv(prog.uniforms.uOffset, pointFlower.offset);
        gl.drawArrays(gl.POINT, 0, pointFlower.numFlowers);

        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        unuseShader(prog);

        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
    }

    // effects
    //common util
    function createEffectProgram(vtxsrc, frgsrc, exunifs, exattrs) {
        let ret = {};
        let unifs = ['uResolution', 'uSrc', 'uDelta'];
        if (exunifs) {
            unifs = unifs.concat(exunifs);
        }
        let attrs = ['aPosition'];
        if (exattrs) {
            attrs = attrs.concat(exattrs);
        }

        ret.program = createShader(vtxsrc, frgsrc, unifs, attrs);
        useShader(ret.program);

        ret.dataArray = new Float32Array([
            -1.0, -1.0,
            1.0, -1.0,
            -1.0, 1.0,
            1.0, 1.0
        ]);
        ret.buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, ret.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, ret.dataArray, gl.STATIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        unuseShader(ret.program);

        return ret;
    }

    // basic usage
    // useEffect(prog, srctex({'texture':texid, 'dtxArray':(f32)[dtx, dty]})); //basic initialize
    // gl.uniform**(...); //additional uniforms
    // drawEffect()
    // unuseEffect(prog)
    // TEXTURE0 makes src
    function useEffect(fxobj, srctex) {
        let prog = fxobj.program;
        useShader(prog);
        gl.uniform3fv(prog.uniforms.uResolution, renderSpec.array);

        if (srctex != null) {
            gl.uniform2fv(prog.uniforms.uDelta, srctex.dtxArray);
            gl.uniform1i(prog.uniforms.uSrc, 0);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, srctex.texture);
        }
    }

    function drawEffect(fxobj) {
        gl.bindBuffer(gl.ARRAY_BUFFER, fxobj.buffer);
        gl.vertexAttribPointer(fxobj.program.attributes.aPosition, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function unuseEffect(fxobj) {
        unuseShader(fxobj.program);
    }

    let effectLib = {};

    function createEffectLib() {

        let vtxsrc, frgsrc;
        //common
        let cmnvtxsrc = SHADERS.fx_common_vsh;

        //background
        frgsrc = SHADERS.bg_fsh;
        effectLib.sceneBg = createEffectProgram(cmnvtxsrc, frgsrc, ['uTimes'], null);

        // make brightpixels buffer
        frgsrc = SHADERS.fx_brightbuf_fsh;
        effectLib.mkBrightBuf = createEffectProgram(cmnvtxsrc, frgsrc, null, null);

        // direction blur
        frgsrc = SHADERS.fx_dirblur_r4_fsh;
        effectLib.dirBlur = createEffectProgram(cmnvtxsrc, frgsrc, ['uBlurDir'], null);

        //final composite
        vtxsrc = SHADERS.pp_final_vsh;
        frgsrc = SHADERS.pp_final_fsh;
        effectLib.finalComp = createEffectProgram(vtxsrc, frgsrc, ['uBloom'], null);
    }

    // background
    function createBackground() {
        //console.log("create background");
    }

    function initBackground() {
        //console.log("init background");
    }

    function renderBackground() {
        gl.disable(gl.DEPTH_TEST);

        useEffect(effectLib.sceneBg, null);
        gl.uniform2f(effectLib.sceneBg.program.uniforms.uTimes, timeInfo.elapsed, timeInfo.delta);
        drawEffect(effectLib.sceneBg);
        unuseEffect(effectLib.sceneBg);

        gl.enable(gl.DEPTH_TEST);
    }

    // post process
    let postProcess = {};

    function createPostProcess() {
        //console.log("create post process");
    }

    function initPostProcess() {
        //console.log("init post process");
    }

    function bindColorTarget(rt) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, rt.frameBuffer);
        gl.viewport(0, 0, rt.width, rt.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
    }

    function renderPostProcess() {
        //gl.enable(gl.TEXTURE_2D);
        gl.disable(gl.DEPTH_TEST);

        //make bright buff
        bindColorTarget(renderSpec.wHalfRT0);
        useEffect(effectLib.mkBrightBuf, renderSpec.mainRT);
        drawEffect(effectLib.mkBrightBuf);
        unuseEffect(effectLib.mkBrightBuf);

        // make bloom
        for (let i = 0; i < 2; i++) {
            let p = 1.5 + 1 * i;
            let s = 2.0 + 1 * i;
            bindColorTarget(renderSpec.wHalfRT1);
            useEffect(effectLib.dirBlur, renderSpec.wHalfRT0);
            gl.uniform4f(effectLib.dirBlur.program.uniforms.uBlurDir, p, 0.0, s, 0.0);
            drawEffect(effectLib.dirBlur);
            unuseEffect(effectLib.dirBlur);

            bindColorTarget(renderSpec.wHalfRT0);
            useEffect(effectLib.dirBlur, renderSpec.wHalfRT1);
            gl.uniform4f(effectLib.dirBlur.program.uniforms.uBlurDir, 0.0, p, 0.0, s);
            drawEffect(effectLib.dirBlur);
            unuseEffect(effectLib.dirBlur);
        }

        //display
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, renderSpec.width, renderSpec.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        useEffect(effectLib.finalComp, renderSpec.mainRT);
        gl.uniform1i(effectLib.finalComp.program.uniforms.uBloom, 1);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, renderSpec.wHalfRT0.texture);
        drawEffect(effectLib.finalComp);
        unuseEffect(effectLib.finalComp);

        gl.enable(gl.DEPTH_TEST);
    }

    /////
    let SceneEnv = {};

    function createScene() {
        createEffectLib();
        createBackground();
        createPointFlowers();
        createPostProcess();
        sceneStandBy = true;
    }

    function initScene() {
        initBackground();
        initPointFlowers();
        initPostProcess();

        updateProjection();
    }

    function updateProjection() {
        //camera.position.z = 17.320508;
        camera.position.z = pointFlower.area.z + projection.nearfar[0];
        projection.angle = Math.atan2(pointFlower.area.y, camera.position.z + pointFlower.area.z) * 180.0 / Math.PI * 2.0;
        Matrix44.loadProjection(projection.matrix, renderSpec.aspect, projection.angle, projection.nearfar[0], projection.nearfar[1]);
    }

    function renderScene() {
        //draw
        Matrix44.loadLookAt(camera.matrix, camera.position, camera.lookat, camera.up);

        gl.enable(gl.DEPTH_TEST);

        //gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, renderSpec.mainRT.frameBuffer);
        gl.viewport(0, 0, renderSpec.mainRT.width, renderSpec.mainRT.height);
        gl.clearColor(0.005, 0, 0.05, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        renderBackground();
        renderPointFlowers();
        renderPostProcess();
    }

    /////
    function setViewports() {
        renderSpec.setSize(gl.canvas.width, gl.canvas.height);

        gl.clearColor(0.2, 0.2, 0.5, 1.0);
        gl.viewport(0, 0, renderSpec.width, renderSpec.height);

        const targets = [
            ['mainRT', renderSpec.width, renderSpec.height, true],
            ['wHalfRT0', renderSpec.halfWidth, renderSpec.halfHeight, false],
            ['wHalfRT1', renderSpec.halfWidth, renderSpec.halfHeight, false]
        ];
        for (const [name, width, height, withDepth] of targets) {
            const previous = renderSpec[name];
            if (previous) deleteRenderTarget(previous);
            renderSpec[name] = createRenderTarget(width, height, withDepth);
        }
    }

    function render() {
        renderScene();
    }

    function getParticleCount() {
        const small = window.innerWidth < 700;
        let count = small ? 900 : 1600;
        const cores = navigator.hardwareConcurrency || 8;
        if (cores <= 4) {
            count = Math.min(count, small ? 650 : 1000);
        }
        return count;
    }

    let running = false;
    let rafId = 0;
    let resizeRaf = 0;
    let booted = false;
    const qualitySteps = [1, 0.8, 0.65, 0.5, 0.4];
    let qualityIndex = 0;
    let sampleStart = 0;
    let sampleFrames = 0;
    let sampleWarmupUntil = 0;
    const canvas = document.getElementById("sakura");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function resizeCanvas() {
        const quality = qualitySteps[qualityIndex];
        const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.25 : 1.5) * quality;
        let w = Math.max(1, Math.round(window.innerWidth * dpr));
        let h = Math.max(1, Math.round(window.innerHeight * dpr));
        const maxPixels = 2400000;
        const scale = Math.min(1, Math.sqrt(maxPixels / (w * h)));
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
        canvas.width = w;
        canvas.height = h;
    }

    function resetPerfSample(now) {
        sampleStart = now;
        sampleFrames = 0;
        sampleWarmupUntil = now + 1800;
    }

    function adaptQuality(now) {
        if (!running) return;
        if (now < sampleWarmupUntil) {
            sampleStart = now;
            sampleFrames = 0;
            return;
        }
        sampleFrames++;
        const elapsed = now - sampleStart;
        if (elapsed < 1200) return;
        const fps = sampleFrames * 1000 / elapsed;
        sampleStart = now;
        sampleFrames = 0;
        if (fps >= 28 || qualityIndex >= qualitySteps.length - 1) return;
        qualityIndex++;
        resizeCanvas();
        setViewports();
        updateProjection();
        sampleWarmupUntil = now + 1800;
    }

    function animate() {
        const now = performance.now();
        timeInfo.elapsed = (now - timeInfo.start) / 1000;
        timeInfo.delta = Math.min((now - timeInfo.prev) / 1000, 0.05);
        timeInfo.prev = now;
        if (running) {
            rafId = requestAnimationFrame(animate);
        }
        adaptQuality(now);
        render();
    }

    function startLoop() {
        if (running || reduceMotion.matches || document.hidden || !gl) return;
        running = true;
        timeInfo.prev = performance.now();
        resetPerfSample(timeInfo.prev);
        rafId = requestAnimationFrame(animate);
    }

    function stopLoop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    function onResize() {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(function() {
            resizeRaf = 0;
            if (!gl) return;
            resizeCanvas();
            setViewports();
            initScene();
            resetPerfSample(performance.now());
            if (reduceMotion.matches) {
                render();
            }
        });
    }

    function onVisibility() {
        if (document.hidden) {
            stopLoop();
        } else if (!reduceMotion.matches) {
            startLoop();
        }
    }

    function onMotionChange() {
        if (reduceMotion.matches) {
            stopLoop();
            if (gl) render();
        } else {
            startLoop();
        }
    }

    function boot() {
        if (booted || !canvas) return;
        booted = true;
        try {
            resizeCanvas();
            gl = canvas.getContext("webgl", {
                alpha: false,
                antialias: false,
                powerPreference: "high-performance"
            }) || canvas.getContext("experimental-webgl", {
                alpha: false,
                antialias: false
            });
            if (!gl) {
                canvas.classList.add("is-unavailable");
                return;
            }
            setViewports();
            createScene();
            initScene();
            timeInfo.start = performance.now();
            timeInfo.prev = timeInfo.start;
            render();
            canvas.classList.add("is-ready");
            document.documentElement.classList.add("scene-ready");
            window.addEventListener("resize", onResize, { passive: true });
            document.addEventListener("visibilitychange", onVisibility);
            if (reduceMotion.addEventListener) {
                reduceMotion.addEventListener("change", onMotionChange);
            }
            if (!reduceMotion.matches) {
                startLoop();
            }
        } catch (error) {
            console.warn("Sakura scene unavailable", error);
            canvas.classList.add("is-unavailable");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }

})();
