# Arduino UNO Q

**Sources:** Arduino UNO Q datasheet ABX00162 / ABX00173; Arduino Debian guide; Arduino UNO Q user manual.

## Board facts

- MPU: Qualcomm QRB2210, 4x Cortex-A53, up to 2.0 GHz, Debian Linux.
- RAM / storage: 2 GB + 16 GB eMMC, or 4 GB + 32 GB eMMC. The board measured on 2026-12-23 is the 4 GB / 32 GB SKU. See `docs/measurements/2026-12-23-u0-board.md`.
- MCU: STM32U585. Not used as the guitar input.
- USB-C is a PD sink and a role-switch port. A powered hub is required before a USB audio device can be attached with other USB gear.
- SSH is available after first setup, typically `ssh arduino@<board>.local` on the same Wi-Fi network.

## What SP-Uno takes

- UNO Q is the experiment board. A pass here is not a pass of G0a or G0b.
- U0 records RAM, eMMC, `uname -m`, and Debian version from the board in hand.
- Do not connect a guitar to the STM32 ADC.
