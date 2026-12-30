import math
from typing import Any, Dict, List, Tuple

Vec3 = Tuple[float, float, float]


def v3(x=0.0, y=0.0, z=0.0) -> Vec3:
    return (float(x), float(y), float(z))


def add(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def sub(a: Vec3, b: Vec3) -> Vec3:
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def scale(a: Vec3, s: float) -> Vec3:
    return (a[0] * s, a[1] * s, a[2] * s)


def dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross(a: Vec3, b: Vec3) -> Vec3:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def length(a: Vec3) -> float:
    return math.sqrt(dot(a, a))


def normalize(a: Vec3) -> Vec3:
    l = length(a)
    return v3() if l == 0 else scale(a, 1.0 / l)


def rotate_x(v: Vec3, theta: float) -> Vec3:
    c = math.cos(theta)
    s = math.sin(theta)
    return (v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c)


def cam_radius_at(ext_deg: float, base: float, amp: float) -> float:
    t = max(0.0, min(90.0, ext_deg)) / 90.0
    return base + amp * math.sin(math.pi * t)


def leg_extension_state(p: Dict[str, Any]) -> Dict[str, Any]:
    knee = (p.get("kneeX", 0.0), p.get("kneeY", 0.62), p.get("kneeZ", 0.36))
    shin_len = p.get("shinLengthM", 0.42)
    pad_dist = p.get("padDistanceM", 0.34)
    shin_m = p.get("shinMassKg", 3.5)
    plates_m = p.get("platesMassKg", 60.0)
    base_r = p.get("camBaseRadiusM", 0.11)
    amp_r = p.get("camAmplitudeM", 0.055)
    g = p.get("gravity", 9.81)
    ext_deg = max(0.0, min(90.0, p.get("extensionDeg", 20.0)))
    omega = p.get("omegaRadS", 0.0)
    alpha = p.get("alphaRadS2", 0.0)

    ext_rad = math.radians(ext_deg)
    theta_rot = -ext_rad

    pad_rel = rotate_x(v3(0, -pad_dist, 0), theta_rot)
    com_rel = rotate_x(v3(0, -shin_len * 0.5, 0), theta_rot)

    pad_point = add(knee, pad_rel)
    shin_com = add(knee, com_rel)

    cam_r = cam_radius_at(ext_deg, base_r, amp_r)
    plate_w = plates_m * g
    shin_w = shin_m * g

    cam_torque_x = plate_w * cam_r
    gravity_shin_x = cross(com_rel, v3(0, -shin_w, 0))[0]
    total_resist_x = cam_torque_x + gravity_shin_x

    inertia = (1.0 / 3.0) * shin_m * shin_len * shin_len + plates_m * cam_r * cam_r
    alpha_rot_x = -alpha
    muscle_torque_x = inertia * alpha_rot_x - total_resist_x
    muscle_mag = abs(muscle_torque_x)

    flex_dir = v3(0, -math.sin(ext_rad), -math.cos(ext_rad))
    pad_force_mag = cam_torque_x / pad_dist if pad_dist > 1e-6 else 0.0
    pad_force_vec = scale(flex_dir, pad_force_mag)
    effective_kg = pad_force_mag / g

    com_rel0 = rotate_x(v3(0, -shin_len * 0.5, 0), 0.0)
    delta_y_com = com_rel[1] - com_rel0[1]
    avg_cam = (cam_radius_at(0, base_r, amp_r) + cam_r) / 2.0
    delta_cable = avg_cam * ext_rad
    delta_u = shin_m * g * delta_y_com + plate_w * delta_cable
    kinetic = 0.5 * inertia * omega * omega
    work = kinetic + delta_u
    power = muscle_mag * abs(omega)

    return {
        "extensionDeg": ext_deg,
        "camRadiusM": cam_r,
        "padForceMagnitudeN": pad_force_mag,
        "effectiveResistanceKg": effective_kg,
        "camTorqueX": cam_torque_x,
        "gravityShinTorqueX": gravity_shin_x,
        "muscleTorqueNm": muscle_mag,
        "inertiaKgM2": inertia,
        "kineticEnergyJ": kinetic,
        "deltaPotentialEnergyJ": delta_u,
        "userWorkJ": work,
        "powerW": power,
        "padPoint": list(pad_point),
        "shinCom": list(shin_com),
    }


def leg_extension_curve(p: Dict[str, Any], samples: int = 91) -> List[Dict[str, Any]]:
    out = []
    for i in range(samples):
        s = i / (samples - 1) if samples > 1 else 0.0
        deg = s * 90.0
        q = dict(p)
        q["extensionDeg"] = deg
        q["omegaRadS"] = 0.0
        q["alphaRadS2"] = 0.0
        res = leg_extension_state(q)
        out.append(
            {
                "s": s,
                "extensionDeg": deg,
                "effectiveResistanceKg": res["effectiveResistanceKg"],
                "camRadiusM": res["camRadiusM"],
                "muscleTorqueNm": res["muscleTorqueNm"],
            }
        )
    return out


def pendulum_press_state(p: Dict[str, Any]) -> Dict[str, Any]:
    pivot = (p.get("pivotX", 0.0), p.get("pivotY", 0.55), p.get("pivotZ", -0.45))
    arm = (
        p.get("armX", 0.0),
        p.get("armY", 0.85),
        p.get("armZ", 0.35),
    )
    crank = (p.get("crankX", 0.0), p.get("crankY", 0.34), p.get("crankZ", 0.26))
    plates_m = p.get("platesMassKg", 60.0)
    extra_m = p.get("extraFootMassKg", 0.0)
    arm_eq_m = p.get("armEquivalentMassKg", 25.0)
    arm_eq_r = p.get("armEquivalentRadiusM", 0.55)
    g = p.get("gravity", 9.81)
    theta_bottom = math.radians(p.get("thetaBottomDeg", 18.0))
    theta_top = math.radians(p.get("thetaTopDeg", -22.0))
    s = p.get("s", 0.0)
    ds_dt = p.get("dsDt", 0.0)
    d2s_dt2 = p.get("d2sDt2", 0.0)

    delta_theta = theta_top - theta_bottom
    theta = theta_bottom + s * delta_theta
    omega = delta_theta * ds_dt
    alpha = delta_theta * d2s_dt2

    foot_rel = rotate_x(arm, theta)
    plate_rel = rotate_x(crank, theta)
    foot_point = add(pivot, foot_rel)
    plate_point = add(pivot, plate_rel)

    push_local = normalize(v3(0, arm[2], -arm[1]))
    push_world = normalize(rotate_x(push_local, theta))

    plate_w = plates_m * g
    extra_w = extra_m * g

    gravity_torque = add(
        cross(plate_rel, v3(0, -plate_w, 0)),
        cross(foot_rel, v3(0, -extra_w, 0)),
    )
    gx = gravity_torque[0]

    inertia = (
        arm_eq_m * arm_eq_r * arm_eq_r
        + plates_m * dot(crank, crank)
        + extra_m * dot(arm, arm)
    )

    user_torque_x = inertia * alpha - gx
    push_per_n = cross(foot_rel, push_world)[0]
    d_eff = abs(push_per_n)
    user_force_scalar = 0.0 if d_eff < 1e-9 else user_torque_x / push_per_n
    user_force_mag = abs(user_force_scalar)
    user_force_vec = scale(push_world, user_force_scalar)

    static_scalar = 0.0 if d_eff < 1e-9 else (-gx) / push_per_n
    eff_res_n = abs(static_scalar)
    eff_res_kg = eff_res_n / g
    eff_vec = scale(push_world, -static_scalar)

    plate_rel_bottom = rotate_x(crank, theta_bottom)
    foot_rel_bottom = rotate_x(arm, theta_bottom)
    delta_u = plates_m * g * (plate_rel[1] - plate_rel_bottom[1]) + extra_m * g * (
        foot_rel[1] - foot_rel_bottom[1]
    )
    kinetic = 0.5 * inertia * omega * omega
    work = kinetic + delta_u
    power = user_torque_x * omega

    return {
        "s": s,
        "thetaRad": theta,
        "footPoint": list(foot_point),
        "platePoint": list(plate_point),
        "gravityTorqueX": gx,
        "effectiveLeverArmM": d_eff,
        "plateHorizontalArmM": abs(plate_rel[2]),
        "userForceMagnitudeN": user_force_mag,
        "userForceKg": user_force_mag / g,
        "effectiveResistanceN": eff_res_n,
        "effectiveResistanceKg": eff_res_kg,
        "inertiaKgM2": inertia,
        "kineticEnergyJ": kinetic,
        "deltaPotentialEnergyJ": delta_u,
        "userWorkJ": work,
        "powerW": power,
        "plateGravityN": plate_w,
    }
