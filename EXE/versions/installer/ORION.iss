#define MyAppName "ORION Optimized"
#define MyAppVersion "0.1.0"
#define MyAppExeName "orion_desktop.exe"

[Setup]
AppId={{B8B6F7C2-2C44-4BA8-A5C0-010100000001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher=ORION
DefaultDirName={autopf}\ORION
DefaultGroupName=ORION
DisableProgramGroupPage=yes
OutputDir=..
OutputBaseFilename=ORION-Setup-{#MyAppVersion}-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=admin
UninstallDisplayIcon={app}\{#MyAppExeName}
CloseApplications=yes

[Files]
Source: "..\target\release\orion_desktop.exe"; DestDir: "{app}"; Flags: ignoreversion

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Icons]
Name: "{autoprograms}\ORION Optimized"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\ORION Optimized"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch ORION Optimized"; Flags: postinstall nowait skipifsilent
