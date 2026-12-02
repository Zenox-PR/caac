// Le canal alpha laisse passer les lettres dans les intervalles entre les pétales.
// Les coordonnées y vont du sommet du lys (0) au pied de la tige (1).
const sommet = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    uv = vec2(position.x * .5 + .5, .5 - position.y * .5);
    gl_Position = vec4(position, 0., 1.);
  }
`;

const surface = `
  precision mediump float;
  uniform sampler2D lys;
  uniform sampler2D palettePixel;
  uniform sampler2D passageSouris;
  uniform float temps;
  uniform int matiere;
  varying vec2 uv;
  void main() {
    vec2 p = (uv - .5) / .978 + .5;
    float souplesse = pow(1. - clamp(p.y, 0., 1.), 1.4);
    float phase = temps * .55 + p.x * 2.8 + p.y * 3.;
    p.x += souplesse * (.006 * sin(phase) + .0025 * cos(temps * .75 - p.y * 6.));
    p.y += souplesse * .004 * cos(phase + p.x * 2.);
    if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard;
    vec4 texel = texture2D(lys, p);
    float empreinte = texture2D(passageSouris, uv).a;
    vec2 grille = vec2(224., 280.);
    vec2 cellule = p * grille;
    vec4 pixel = texture2D(lys, (floor(cellule) + .5) / grille);
    vec3 couleur = mix(texel.rgb, pixel.rgb, pixel.a * (matiere == 0 ? .8 : .3));
    float relief = max(couleur.r, max(couleur.g, couleur.b));
    float passage = .5 + .5 * sin(temps * .48 + p.y * 3.8 - p.x * 4.);
    float lueur = smoothstep(.34, .98, passage) * smoothstep(.09, .84, relief);
    if (matiere == 0) {
      // Une vague cuivrée traverse le flanc droit du lys violet.
      float flanc = smoothstep(.32, .94, p.x) * (1. - smoothstep(.53, .9, p.y));
      couleur = mix(couleur, vec3(relief * 1.18, relief * .48, relief * .16),
                    lueur * flanc * .18);
    } else if (matiere == 1) {
      // Une lumière chaude traverse les parties fines des pétales.
      couleur *= vec3(.91, .88, .99) + vec3(.25, .22, .04) * lueur;
      couleur += vec3(.11, .047, .009) * lueur * relief;
    } else {
      // Une fine bande froide puis chaude suit les replis déjà présents dans la texture.
      float reflet = pow(passage, 5.) * relief * relief;
      couleur += mix(vec3(.12,.12,.27), vec3(.28,.11,.08), p.x) * reflet;
    }
    float grain = smoothstep(.32,.64,max(abs(fract(cellule.x)-.5),abs(fract(cellule.y)-.5)));
    couleur *= (1. - grain * (matiere == 0 ? .17 : .035)) * (.96 + .09 * lueur);
    vec3 cuivreOuViolet = texture2D(palettePixel, p).rgb;
    float revelation = smoothstep(.06, .87, empreinte);
    // Les deux palettes partagent les mêmes coordonnées animées et le même contour.
    gl_FragColor = vec4(mix(couleur, cuivreOuViolet * (.96 + .09 * lueur), revelation), texel.a);
  }
`;

export function creerRendu(canvas, image, versionPixel, matiere, masque) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const programme = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, sommet], [gl.FRAGMENT_SHADER, surface]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(programme, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(programme);
  if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) return null;
  gl.useProgram(programme);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(programme, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  function chargerTexture(unite, nom, source) {
    gl.activeTexture(gl.TEXTURE0 + unite);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(gl.getUniformLocation(programme, nom), unite);
  }
  chargerTexture(0, "lys", image);
  chargerTexture(1, "palettePixel", versionPixel);
  chargerTexture(2, "passageSouris", masque);
  gl.uniform1i(gl.getUniformLocation(programme, "matiere"), matiere);
  const temps = gl.getUniformLocation(programme, "temps");
  return (secondes, masqueModifie) => {
    if (masqueModifie) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, masque);
    const densite = Math.min(window.devicePixelRatio || 1, 1.5);
    const largeur = Math.max(1, Math.round(image.clientWidth * densite));
    const hauteur = Math.max(1, Math.round(image.clientHeight * densite));
    if (canvas.width !== largeur || canvas.height !== hauteur) {
      canvas.width = largeur;
      canvas.height = hauteur;
      gl.viewport(0, 0, largeur, hauteur);
    }
    gl.uniform1f(temps, secondes);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
