function SetupInitialTimeline() {
   anime.timeline()
       .add({
          targets: ".title-group .line",
          scaleX: [0, 1],
          easing: "easeInOutExpo",
          duration: 700,
          opacity: [0.5,1],
          delay: 600
       })
       .add({
          targets: ".title",
          opacity: [0, 1],
          translateY: [20,0],
          duration: 1000,
          offset: '-=200'
       })
       .add({
          targets: ".icon-group",
          opacity: [0, 1],
          translateY: [-20,0],
          easing: "easeOutBack",
          duration: 600,
          offset: '-=550',
          complete: () => {
             document.querySelector(".icon-group").style.transform = "";
          }
       })
}

function SetupBanner() {
    let banner = document.getElementById("site-banner");
    new IntersectionObserver(([entry]) => {
        banner.classList.toggle("visible", !entry.isIntersecting);
    }, { rootMargin: "-60px 0px 0px 0px" }).observe(document.querySelector(".title-group .title"));
}

const TWENTYONE_VERTEX = `
attribute vec2 position;
void main() {
    gl_Position = vec4(position, 0.0, 1.0);
}`;

const TWENTYONE_FRAGMENT = `
precision highp float;

uniform vec2 resolution;
uniform float time;

const vec3 background_color = vec3(0.9843, 0.9725, 0.9451);
const vec3 circle_color = vec3(0.9608, 0.9216, 0.9294);
const float circle_multiplier = 8.0;
const float speed = 0.2;

float checker(vec2 cell) {
    cell = clamp(cell, 0.0, 3.0);
    return mod(cell.x + cell.y, 2.0) == 0.0 ? 1.0 : 0.0;
}

float placeholder_texture(vec2 uv) {
    vec2 p = clamp(uv * 4.0 - 0.5, 0.0, 3.0);
    vec2 i = floor(p);
    vec2 f = p - i;
    float top = mix(checker(i), checker(i + vec2(1.0, 0.0)), f.x);
    float bottom = mix(checker(i + vec2(0.0, 1.0)), checker(i + vec2(1.0, 1.0)), f.x);
    return mix(top, bottom, f.y);
}

void main() {
    vec2 pixel = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
    float panel_height = resolution.y;
    vec2 direction_norm = normalize(vec2(1.0, 1.0));
    mat2 rotation = mat2(vec2(1.0, -1.0), vec2(1.0, 1.0));
    mat2 inverse_rotation = mat2(vec2(0.5, 0.5), vec2(-0.5, 0.5));
    vec2 offset = direction_norm * time * speed;
    vec2 uv = pixel / panel_height;
    vec2 tiled_UV = rotation * (uv * circle_multiplier - offset);
    float edge = circle_multiplier * 1.5 / panel_height;
    float circle_alpha = 0.0;
    for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
            vec2 cell = floor(tiled_UV) + vec2(float(x), float(y)) + 0.5;
            float dist = distance(tiled_UV, cell);
            vec2 cell_center = (inverse_rotation * cell + offset) / circle_multiplier * panel_height;
            float radius = placeholder_texture(cell_center / resolution);
            circle_alpha = max(circle_alpha, 1.0 - smoothstep(radius - edge, radius + edge, dist));
        }
    }
    gl_FragColor = vec4(mix(background_color, circle_color, circle_alpha), 1.0);
}`;

function SetupTwentyOne() {
    let canvas = document.getElementById("twentyone-bg");
    let gl = canvas && canvas.getContext("webgl");
    if (!gl) {
        return;
    }

    function Compile(type, source) {
        let shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    }

    let program = gl.createProgram();
    gl.attachShader(program, Compile(gl.VERTEX_SHADER, TWENTYONE_VERTEX));
    gl.attachShader(program, Compile(gl.FRAGMENT_SHADER, TWENTYONE_FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        return;
    }
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    let position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    let uniforms = {};
    for (let name of ["resolution", "time"]) {
        uniforms[name] = gl.getUniformLocation(program, name);
    }

    let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let running = false;

    function Resize() {
        let scale = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = canvas.clientWidth * scale;
        canvas.height = canvas.clientHeight * scale;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        Draw(performance.now());
    }

    function Draw(now) {
        gl.uniform1f(uniforms.time, reducedMotion ? 0 : now / 1000);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function Frame(now) {
        if (!visible) {
            running = false;
            return;
        }
        Draw(now);
        requestAnimationFrame(Frame);
    }

    new ResizeObserver(Resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !running && !reducedMotion) {
            running = true;
            requestAnimationFrame(Frame);
        }
    }).observe(canvas);
}

$(document).ready(() => {
    VANTA.NET({
        el: ".title-section",
        mouseControls: false,
        touchControls: false,
        gyroControls: false,
        minHeight: 200.00,
        minWidth: 200.00,
        scale: 1,
        scaleMobile: 1.00,
        color: 0xb008081,
        backgroundColor: 0x101e,
    });
    SetupInitialTimeline();
    SetupBanner();
    SetupTwentyOne();
    sal({
        threshold: 0.01
    });
});