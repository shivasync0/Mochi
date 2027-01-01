import { T, group, oval, cord, rig, sides, fluff, coat, gem } from "./rig.ts";
export default function ziggy() {
  const { body, head, eye, idle } = rig(3.484);
  body.name = "ziggy";
  const sand = 0xf2a04c,
    cream = 0xffedc9,
    brown = 0x502429;
  head.position.y = 1.71;
  const ears: T.Group[] = [];
  const tail = group(body, 0.56, 0.41, -0.395);
  tail.name = "Tail";
  const plume = oval(tail, sand, [0.567, 0.23, 0], [0.804, 0.353, 0.359], 64);
  plume.rotation.z = 0.47;
  coat(plume, (x) => new T.Color(x > 0.407 ? cream : sand), 8000, 0.059);
  fluff(oval(body, sand, [0, 0.783, 0], [0.672, 0.772, 0.567]), sand);
  fluff(oval(body, cream, [0, 0.72, 0.24], [0.532, 0.665, 0.394]), cream);
  const face = oval(head, sand, [0, 0, 0], [1.028, 0.799, 0.784], 96);
  coat(
    face,
    (x, y) => new T.Color(y < -0.27 + 0.37 * Math.abs(x) ? cream : sand),
    14400,
    0.053,
  );
  for (const s of sides) {
    const ear = group(head, s * 0.579, 0.397, -0.136);
    ears.push(ear);
    ear.name = s < 0 ? "Ear_L" : "Ear_R";
    const outer = oval(ear, sand, [0, 0.529, 0], [0.462, 0.84, 0.258], 64);
    coat(outer, (_, y) => new T.Color(y > 0.75 ? brown : sand), 6300, 0.049);
    oval(ear, cream, [0, 0.566, 0.106], [0.391, 0.697, 0.207]);
    oval(ear, 0xd26751, [0, 0.599, 0.179], [0.312, 0.596, 0.155]);
    fluff(
      oval(ear, cream, [0, 0.343, 0.253], [0.253, 0.242, 0.128]),
      cream,
      1100,
      0.077,
    );
    eye(s * 0.407, -0.055, 0.735, 0.223, 0x427b6b);
    oval(
      head,
      brown,
      [s * 0.438, 0.259, 0.656],
      [0.128, 0.036, 0.057],
    ).rotation.z = -s * 0.171;
    oval(head, cream, [s * 0.077, -0.248, 0.744], [0.204, 0.163, 0.173]);
    cord(
      head,
      brown,
      0.014,
      [0, -0.249, 0.924],
      [s * 0.082, -0.305, 0.914],
      [s * 0.14, -0.278, 0.909],
    );
    const front = group(body, 0, 0, 0);
    front.name = s < 0 ? "Front_L" : "Front_R";
    oval(front, sand, [s * 0.329, 0.48, 0.43], [0.19, 0.425, 0.201]);
    const foot = group(body, 0, 0, 0);
    foot.name = s < 0 ? "Step_L" : "Step_R";
    oval(front, brown, [s * 0.329, 0.181, 0.509], [0.202, 0.178, 0.236]);
    oval(foot, sand, [s * 0.549, 0.26, 0.127], [0.249, 0.252, 0.317]);
  }
  oval(
    head,
    brown,
    [0, -0.17, 0.924],
    [0.115, 0.076, 0.069],
  ).material.roughness = 0.27;
  oval(body, 0xc43d51, [0, 1, 0.09], [0.738, 0.203, 0.603]);
  gem(body, 0, 0.938, 0.706, 0xffce42);
  return idle(3.05, (t, w) => {
    ears.forEach(
      (ear, i) =>
        (ear.rotation.z =
          -sides[i] *
          (0.452 +
            0.04 * w +
            0.221 * Math.exp(-((((t + 0.31 * i) % 4) - 2) ** 2) / 0.023))),
    );
    tail.rotation.z = 0.146 * Math.sin(3.23 * t);
  });
}
