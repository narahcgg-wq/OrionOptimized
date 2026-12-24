# ORION Desktop v0.1.0

Native Windows 10/11 control center written in Rust.

## Included

- Live CPU, memory, storage and device information.
- First-run profile setup: Balanced, Gaming, High performance and Ultimate desktop.
- Power-plan activation through a Windows UAC prompt.
- Safe current-user TEMP cleanup; locked files are skipped.
- Optional DNS flush and DISM/SFC repair actions.
- Shortcuts to Game Mode, graphics, startup, display, privacy, Recall/AI and storage settings.
- Windows restore-point request.
- Inno Setup installer that launches ORION after installation.

## Safety

ORION does not silently apply changes. It does not disable Defender, firewall, SmartScreen, Windows Update, core services, security mitigations, driver updates or accessibility features. It does not import unsigned third-party power plans, flash firmware, overclock hardware or delete files outside the current user's TEMP folder.

Windows AI features vary by edition, hardware and region. This release links to Microsoft's own privacy and Recall controls instead of removing AI packages or applying undocumented policies.

## Build on Windows

Install stable Rust and Visual Studio Build Tools (MSVC C++ workload), then run:

    cd EXE/versions
    cargo build --release

Executable: target/release/orion_desktop.exe

Install Inno Setup 6 and run:

    iscc installer/ORION.iss

## Power profile notes

Balanced is the recommended default for general use and most modern laptops. High/Ultimate Performance can increase idle power, temperature and fan noise; results depend on CPU, firmware, cooling and workload. Gaming keeps Balanced and enables Windows Game Mode rather than forcing maximum clocks.

Community discussions are mixed and are not controlled benchmarks:
- https://www.reddit.com/r/Windows11/comments/1tvtuuu/are_there_any_major_performance_differences/
- https://www.reddit.com/r/Amd/comments/1plzquw/
- https://www.reddit.com/r/OptimizedGaming/comments/1dr35y0/which_windows_1011_power_plan_should_you_pick_for/

ORION does not bundle community-made .pow files or promise FPS gains.
