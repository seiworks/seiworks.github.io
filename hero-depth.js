// 首屏照片景深：天空與陸地分層，讓雲、城市、海以不同幅度移動。
// 不支援 WebGL、載入失敗或使用者設定減少動態時，維持 style.css 的靜態背景。
(function () {
    const hero = document.querySelector('.firstView__container');
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'firstView__depth';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return;

    const vertexSource = `
        attribute vec2 position;
        varying vec2 screen;
        void main() {
            screen = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
            gl_Position = vec4(position, 0.0, 1.0);
        }`;

    // 深度圖：R＝雲的遠近、G＝海的遠近、B＝陸地與海的範圍
    const fragmentSource = `
        precision highp float;
        varying vec2 screen;
        uniform sampler2D photo;
        uniform sampler2D depth;
        uniform sampler2D sky;
        uniform vec2 scale;
        uniform vec2 origin;
        uniform vec2 pointer;
        uniform float scroll;
        uniform float time;
        void main() {
            vec2 uv = origin + screen * scale;
            vec2 shift = vec2(pointer.x * 0.02, pointer.y * 0.008 + scroll * 0.05);

            // 天空：越厚的雲移動越多，並緩慢飄動
            float cloud = texture2D(depth, uv).r;
            vec2 skyAt = uv + shift * (0.5 - cloud);
            skyAt.x += sin(time * 0.12 + uv.y * 3.0) * 0.004;
            vec3 color = texture2D(sky, skyAt).rgb;

            // 城市整塊平移，不會變形；海越靠近移動越多，加上輕微起伏
            vec2 landAt = uv - shift * 0.5;
            float near = texture2D(depth, landAt).g;
            landAt -= shift * near;
            float wave = smoothstep(0.02, 0.3, near);
            landAt += wave * vec2(sin(landAt.y * 260.0 + time * 1.4), sin(landAt.x * 60.0 + time * 1.1)) * vec2(0.0016, 0.0008);
            float land = texture2D(depth, uv - shift * 0.5).b;
            gl_FragColor = vec4(mix(color, texture2D(photo, landAt).rgb, land), 1.0);
        }`;

    function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    }

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniform = {};
    ['photo', 'depth', 'sky', 'scale', 'origin', 'pointer', 'scroll', 'time'].forEach(function (name) {
        uniform[name] = gl.getUniformLocation(program, name);
    });

    function loadImage(url) {
        return fetch(url).then(function (response) {
            if (!response.ok) throw new Error(url);
            return response.blob();
        }).then(createImageBitmap);
    }

    function setTexture(unit, image) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    }

    Promise.all([loadImage('images/fv_bg.jpg'), loadImage('images/fv_depth.png'), loadImage('images/fv_sky.jpg')]).then(function (images) {
        const photoRatio = images[0].width / images[0].height;
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        let visible = true;
        let frame = 0;

        setTexture(0, images[0]);
        setTexture(1, images[1]);
        setTexture(2, images[2]);
        gl.uniform1i(uniform.photo, 0);
        gl.uniform1i(uniform.depth, 1);
        gl.uniform1i(uniform.sky, 2);

        // 等同 background-size: cover，並放大 8% 留出移動空間
        function resize() {
            const width = hero.clientWidth;
            const height = hero.clientHeight;
            const density = Math.min(window.devicePixelRatio || 1, 1.5);
            const narrow = window.innerWidth <= 540;
            const ratio = width / height;
            const zoom = 1 / 1.08;
            const scaleX = Math.min(1, ratio / photoRatio) * zoom;
            const scaleY = Math.min(1, photoRatio / ratio) * zoom;

            canvas.width = Math.round(width * density);
            canvas.height = Math.round(height * density);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(uniform.scale, scaleX, scaleY);
            gl.uniform2f(uniform.origin, (1 - scaleX) * (narrow ? 0.7 : 0.5), (1 - scaleY) * (narrow ? 0.5 : 0.6));
        }

        function draw(now) {
            frame = 0;
            if (!visible) return;
            const seconds = now / 1000;
            current.x += (target.x - current.x) * 0.06;
            current.y += (target.y - current.y) * 0.06;
            // 沒有滑鼠時也會緩慢移動，手機看得到景深
            gl.uniform2f(uniform.pointer,
                current.x + Math.sin(seconds * 0.45) * 0.35,
                current.y + Math.cos(seconds * 0.35) * 0.25);
            gl.uniform1f(uniform.scroll, Math.min(1, window.scrollY / hero.clientHeight));
            gl.uniform1f(uniform.time, seconds);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            frame = requestAnimationFrame(draw);
        }

        function start() {
            if (!frame) frame = requestAnimationFrame(draw);
        }

        hero.addEventListener('pointermove', function (event) {
            if (event.pointerType !== 'mouse') return;
            const box = hero.getBoundingClientRect();
            target.x = (event.clientX - box.left) / box.width * 2 - 1;
            target.y = (event.clientY - box.top) / box.height * 2 - 1;
        });
        hero.addEventListener('pointerleave', function () {
            target.x = 0;
            target.y = 0;
        });
        window.addEventListener('resize', resize);
        canvas.addEventListener('webglcontextlost', function () {
            visible = false;
            canvas.remove();
            hero.classList.remove('has-depth');
        });

        // 首屏離開畫面就停止運算
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting && canvas.isConnected;
            if (visible) start();
        }).observe(hero);

        resize();
        hero.prepend(canvas);
        hero.classList.add('has-depth');
        start();
    }).catch(function () {
        canvas.remove();
    });
})();
