import { T, group, oval, cord, rig, sides, smile, gem } from "./rig.ts";
export default function ember() {
  const { body, head, eye, idle } = rig(3.236);
  body.name = "ember";
  const violet = 0x7843bf,
    lilac = 0xc582ef,
    amber = 0xffaa39,
    plum = 0x442469;
  head.position.y = 2.006;
  oval(head, violet, [0, 0, 0], [1.08, 0.914, 0.838], 64);
  oval(body, violet, [0, 0.785, 0], [0.756, 0.813, 0.609]);
  const wings: T.Group[] = [];
  for (let i = 0; i < 4; i++)
    oval(
      body,
      0xffbd69,
      [0, 0.408 + 0.194 * i, 0.488],
      [0.426 + 0.028 * Math.sin(i), 0.154, 0.237],
    );
  for (const s of sides) {
    const horn = group(head, s * 0.621, 0.579, -0.116);
    horn.rotation.z = -s * 0.354;
    for (let i = 0; i < 4; i++)
      oval(
        horn,
        i % 2 ? 0xffcb65 : amber,
        [0, 0.128 * i + 0.08, -0.021 * i * i],
        [0.229 - 0.039 * i, 0.175, 0.213 - 0.032 * i],
      );
    oval(
      head,
      lilac,
      [s * 0.917, 0.282, -0.164],
      [0.211, 0.476, 0.185],
    ).rotation.z = -s * 1.037;
    eye(s * 0.454, 0.037, 0.775, 0.232, 0xf78021);
    for (let i = 0; i < 3; i++)
      oval(
        head,
        lilac,
        [s * (0.714 + 0.076 * i), -0.207 + 0.057 * i, 0.6 - 0.071 * i],
        [0.041, 0.038, 0.035],
      );
    const wing = group(body, s * 0.463, 0.97, -0.353);
    wings.push(wing);
    wing.name = s < 0 ? "Wing_L" : "Wing_R";
    wing.scale.x = s;
    const outline = new T.Shape();
    outline.moveTo(0, 0);
    outline.quadraticCurveTo(0.368, 0.861, 1.023, 0.708);
    outline.quadraticCurveTo(0.769, 0.367, 1.137, -0.195);
    outline.quadraticCurveTo(0.824, 0.074, 0.621, -0.349);
    outline.quadraticCurveTo(0.335, -0.139, 0, -0.48);
    outline.closePath();
    wing.add(
      new T.Mesh(
        new T.ExtrudeGeometry(outline, {
          depth: 0.076,
          bevelSize: 0.03,
          bevelThickness: 0.029,
          bevelSegments: 4,
        }),
        new T.MeshStandardMaterial({ color: 0xe56c8f }),
      ),
    );
    cord(
      wing,
      plum,
      0.067,
      [0, 0, 0.061],
      [0.456, 0.577, 0.068],
      [1.023, 0.708, 0.072],
    );
    cord(
      wing,
      violet,
      0.042,
      [0.456, 0.577, 0.106],
      [0.546, 0.135, 0.109],
      [0.621, -0.349, 0.1],
    );
    cord(
      wing,
      plum,
      0.048,
      [1.023, 0.708, 0.072],
      [0.948, 0.273, 0.093],
      [1.137, -0.195, 0.098],
    );
    const arm = group(body, s * 0.531, 0.99, 0.43);
    arm.name = s < 0 ? "Arm_L" : "Arm_R";
    oval(arm, violet, [0, -0.241, 0], [0.198, 0.365, 0.191]).rotation.z =
      -s * 0.36;
    const foot = group(body, 0, 0, 0);
    foot.name = s < 0 ? "Step_L" : "Step_R";
    oval(foot, plum, [s * 0.477, 0.23, 0.401], [0.326, 0.237, 0.336]);
    for (let j = -1; j <= 1; j++)
      oval(
        foot,
        0xffdda1,
        [s * 0.477 + j * 0.132, 0.17, 0.716 - 0.032 * j * j],
        [0.062, 0.061, 0.089],
      );
  }
  const jewel = gem(head, 0, 0.534, 0.696, amber);
  oval(head, lilac, [0, -0.291, 0.759], [0.491, 0.307, 0.257]);
  for (const s of sides)
    oval(head, plum, [s * 0.168, -0.212, 1], [0.044, 0.032, 0.022]);
  smile(head, 0.981, -0.377);
  return idle(2.55, (t, w) => {
    wings.forEach(
      (wing, i) =>
        (wing.rotation.z =
          sides[i] * (0.077 + 0.143 * w + 0.062 * Math.sin(t * 5.1))),
    );
    jewel.material.emissiveIntensity = 1.3 + 0.72 * w;
  });
}
