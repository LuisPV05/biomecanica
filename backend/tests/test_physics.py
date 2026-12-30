import math
import physics


def test_leg_extension_work_energy():
    p = {
        "platesMassKg": 60,
        "extensionDeg": 80,
        "omegaRadS": 1.1,
        "alphaRadS2": 0.5,
    }
    res = physics.leg_extension_state(p)
    assert abs(res["userWorkJ"] - (res["kineticEnergyJ"] + res["deltaPotentialEnergyJ"])) < 1e-6
    assert res["deltaPotentialEnergyJ"] > 0


def test_pendulum_static_equilibrium():
    res = physics.pendulum_press_state({"s": 0.0, "dsDt": 0.0, "d2sDt2": 0.0})
    assert res["gravityTorqueX"] > 0
    assert res["effectiveResistanceKg"] > 0
    assert math.isfinite(res["effectiveLeverArmM"])
