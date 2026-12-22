"""Placeholder until DSP modules land; keeps pytest wired in CI/agent verify."""


def test_package_importable() -> None:
    import sp_uno

    assert sp_uno.__version__