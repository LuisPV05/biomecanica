import type { Force, Joint } from './types';
import type { Vec3 } from './vec3';
import { add, cross, dot, normalize, sub, v3 } from './vec3';

export function torqueAboutPoint(
  point: Vec3,
  forcePoint: Vec3,
  force: Vec3,
): Vec3 {
  return cross(sub(forcePoint, point), force);
}

export function torqueAlongAxis(torque: Vec3, axis: Vec3): number {
  return dot(torque, normalize(axis));
}

export function computeExternalTorque(
  joint: Joint,
  forces: Force[],
): { vector: Vec3; alongAxis: number } {
  let total = v3();

  for (const force of forces) {
    total = add(
      total,
      torqueAboutPoint(joint.position, force.point, force.vector),
    );
  }

  return {
    vector: total,
    alongAxis: torqueAlongAxis(total, joint.axis),
  };
}
