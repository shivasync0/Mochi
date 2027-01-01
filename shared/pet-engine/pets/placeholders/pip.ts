import { T, group, oval, cord, rig, sides, fluff, gem } from "./rig.ts";
export default function pip() {
  const { body, head, eye, idle } = rig(3.311);
  body.name = "pip";
  const coffee = 0x805139,
    honey = 0xd09755,
    cream = 0xffeaca;
  const wings: T.Group[] = [];
  head.position.y = 2.09;
  fluff(oval(head, coffee, [0, 0, 0], [1.24, 1, 0.87], 64), coffee, 13500);
  fluff(oval(body, honey, [0, 0.94, 0], [0.98, 0.92, 0.72]), honey);
  oval(body, cream, [0, 0.864, 0.254], [0.804, 0.788, 0.516]);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 3 - row; i++) {
      const x = (i - 1 + row * 0.5) * 0.297,
        y = 0.873 - 0.21 * row,
        z = 0.77 - 0.46 * x * x - 0.033 * row;
      cord(
        body,
        honey,
        0.029,
        [x - 0.075, y, z - 0.009],
        [x, y - 0.059, z + 0.007],
        [x + 0.075, y, z - 0.009],
      );
    }
  for (const s of sides) {
    const tuft = fluff(
      oval(head, coffee, [s * 0.838, 0.651, -0.084], [0.256, 0.493, 0.232]),
      coffee,
      1000,
    );
    tuft.rotation.z = -s * 0.63;
    fluff(
      oval(head, cream, [s * 0.43, -0.041, 0.423], [0.685, 0.763, 0.46]),
      cream,
      5800,
      0.028,
    );
    eye(s * 0.491, -0.034, 0.848, 0.347, 0xf49923);
    const brow = oval(
      head,
      honey,
      [s * 0.469, 0.497, 0.752],
      [0.269, 0.074, 0.06],
    );
    brow.rotation.z = s * 0.17;
    const wing = group(body, s * 0.763, 1.16, 0.224);
    wings.push(wing);
    wing.name = s < 0 ? "Wing_L" : "Wing_R";
    for (let j = 0; j < 3; j++)
      fluff(
        oval(
          wing,
          j === 1 ? honey : coffee,
          [s * (0.13 - 0.105 * j), -0.34, 0.068 * j],
          [0.227, 0.526 - 0.044 * j, 0.222],
        ),
        j === 1 ? honey : coffee,
        800,
      );
    const foot = group(body, 0, 0, 0);
    foot.name = s < 0 ? "Step_L" : "Step_R";
    for (let i = -1; i <= 1; i++)
      oval(
        foot,
        0xff992a,
        [s * 0.41 + i * 0.151, 0.151, 0.451],
        [0.118, 0.158, 0.273],
      );
  }
  const beak = oval(head, 0xff9922, [0, -0.273, 0.895], [0.151, 0.179, 0.172]);
  beak.rotation.x = -0.43;
  oval(body, 0x166870, [0, 1.195, 0.04], [0.945, 0.178, 0.792]);
  gem(body, 0, 1.141, 0.842, 0xffb126);
  return idle(2.4, (t, w) => {
    head.rotation.z += 0.182 * Math.sin(0.94 * t) ** 7;
    wings.forEach(
      (wing, i) => (wing.rotation.z = sides[i] * (0.14 + 0.085 * w)),
    );
  });
}
