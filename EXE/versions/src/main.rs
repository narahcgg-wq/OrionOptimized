#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose::STANDARD, Engine as _};
use eframe::egui;
use std::{env, fs, path::PathBuf, process::Command, time::Duration};
use sysinfo::{Disks, System};

const BALANCED: &str = "381b4222-f694-41f0-9685-ff5bb260df2e";
const HIGH: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";
const ULTIMATE: &str = "e9a42b02-d5df-448d-aa00-03f14749eb61";

#[derive(Clone, Copy, PartialEq)]
enum Page { Dashboard, Setup, Optimizer, Power, Maintenance, Privacy, About }
impl Page {
    fn label(self) -> &'static str {
        match self {
            Self::Dashboard => "Dashboard", Self::Setup => "Quick setup",
            Self::Optimizer => "Optimizer", Self::Power => "Power plans",
            Self::Maintenance => "Maintenance", Self::Privacy => "Privacy",
            Self::About => "About ORION",
        }
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Preset { Balanced, Gaming, High, Ultimate }
impl Preset {
    fn label(self) -> &'static str {
        match self {
            Self::Balanced => "Balanced", Self::Gaming => "Gaming",
            Self::High => "High performance", Self::Ultimate => "Ultimate desktop",
        }
    }
    fn description(self) -> &'static str {
        match self {
            Self::Balanced => "Best default for most PCs and laptops. Windows dynamically balances boost, heat and power.",
            Self::Gaming => "Keeps Balanced and enables Windows Game Mode. A sensible gaming starting point.",
            Self::High => "Uses High performance when available. Higher idle power, heat and fan activity are possible.",
            Self::Ultimate => "Uses Ultimate Performance for plugged-in desktops and sustained workloads. FPS gains are not guaranteed.",
        }
    }
}

struct OrionApp {
    system: System,
    disks: Disks,
    page: Page,
    preset: Preset,
    status: String,
    error: bool,
    cleaned: Option<usize>,
}

impl OrionApp {
    fn new(cc: &eframe::CreationContext<'_>) -> Self {
        let mut style = (*cc.egui_ctx.style()).clone();
        style.visuals = egui::Visuals::dark();
        style.visuals.panel_fill = egui::Color32::from_rgb(9, 9, 9);
        style.visuals.window_fill = egui::Color32::from_rgb(16, 16, 16);
        style.visuals.override_text_color = Some(egui::Color32::from_rgb(242, 232, 216));
        cc.egui_ctx.set_style(style);
        let mut system = System::new_all();
        system.refresh_all();
        Self {
            system, disks: Disks::new_with_refreshed_list(),
            page: Page::Setup, preset: Preset::Balanced,
            status: "Welcome to ORION. Choose a profile; no changes happen until you apply it.".into(),
            error: false, cleaned: None,
        }
    }

    fn status(&mut self, result: Result<String, String>) {
        match result {
            Ok(s) => { self.status = s; self.error = false; }
            Err(e) => { self.status = e; self.error = true; }
        }
    }

    fn refresh(&mut self) {
        self.system.refresh_cpu_usage();
        self.system.refresh_memory();
        self.disks.refresh(true);
    }

    fn apply(&mut self, preset: Preset) {
        #[cfg(target_os = "windows")]
        {
            let script = preset_script(preset);
            let result = run_elevated(&script).map(|_| format!("{} profile applied. Check temperatures and power use during your own workload.", preset.label()));
            self.status(result);
        }
        #[cfg(not(target_os = "windows"))]
        self.status(Err("Optimization actions are available only on Windows 10/11.".into()));
    }

    fn button(ui: &mut egui::Ui, text: &str) -> bool {
        ui.add_sized([ui.available_width().min(360.0), 36.0],
            egui::Button::new(text).fill(egui::Color32::from_rgb(43, 24, 24))
                .stroke(egui::Stroke::new(1.0, egui::Color32::from_rgb(112, 48, 48)))
        ).clicked()
    }

    fn heading(ui: &mut egui::Ui, title: &str, subtitle: &str) {
        ui.heading(egui::RichText::new(title).size(27.0).strong());
        ui.label(egui::RichText::new(subtitle).size(12.0).color(egui::Color32::GRAY));
        ui.add_space(14.0);
    }

    fn elevated_action(&mut self, script: &str, success: &str) {
        #[cfg(target_os = "windows")]
        self.status(run_elevated(script).map(|_| success.to_string()));
        #[cfg(not(target_os = "windows"))]
        self.status(Err("This action requires Windows 10/11.".into()));
    }

    fn open_settings(&mut self, uri: &str) {
        #[cfg(target_os = "windows")]
        {
            let result = Command::new("cmd").args(["/C", "start", "", uri]).status();
            self.status(result.map_err(|e| e.to_string()).and_then(|s|
                if s.success() { Ok(format!("Opened {uri}")) } else { Err("Windows could not open this Settings page.".into()) }));
        }
        #[cfg(not(target_os = "windows"))]
        self.status(Err("Windows Settings is unavailable on this platform.".into()));
    }

    fn clean_temp(&mut self) {
        let Some(path) = env::var_os("TEMP").map(PathBuf::from) else {
            self.status(Err("The TEMP folder could not be located.".into())); return;
        };
        match clean_user_temp(&path) {
            Ok(n) => { self.cleaned = Some(n); self.status(Ok(format!("Removed {n} temporary items. Locked files were skipped."))); }
            Err(e) => self.status(Err(e)),
        }
    }
}

impl eframe::App for OrionApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        self.refresh();
        ctx.request_repaint_after(Duration::from_secs(1));

        egui::TopBottomPanel::top("top")
            .frame(egui::Frame::new().fill(egui::Color32::from_rgb(12,12,12)).inner_margin(egui::Margin::symmetric(20,13)))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(egui::RichText::new("ORION").size(23.0).strong());
                    ui.label(egui::RichText::new("OPTIMIZED").size(10.0).color(egui::Color32::from_rgb(184,50,53)));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(egui::RichText::new("WINDOWS 10 / 11  •  v0.1.0").size(10.0).color(egui::Color32::GRAY));
                    });
                });
            });

        egui::SidePanel::left("nav").resizable(false).exact_width(185.0)
            .frame(egui::Frame::new().fill(egui::Color32::from_rgb(13,13,13)).inner_margin(14.0))
            .show(ctx, |ui| {
                ui.add_space(12.0);
                ui.label(egui::RichText::new("CONTROL CENTER").size(9.0).color(egui::Color32::GRAY));
                ui.add_space(12.0);
                for p in [Page::Dashboard,Page::Setup,Page::Optimizer,Page::Power,Page::Maintenance,Page::Privacy,Page::About] {
                    let selected = self.page == p;
                    let fill = if selected { egui::Color32::from_rgb(48,25,25) } else { egui::Color32::TRANSPARENT };
                    if ui.add_sized([155.0,35.0],egui::Button::new(p.label()).fill(fill)).clicked() { self.page=p; }
                }
                ui.with_layout(egui::Layout::bottom_up(egui::Align::LEFT),|ui| {
                    ui.label(egui::RichText::new("SAFE BY DEFAULT").size(9.0).color(egui::Color32::from_rgb(184,70,70)));
                });
            });

        egui::CentralPanel::default().frame(egui::Frame::new().fill(egui::Color32::from_rgb(9,9,9)).inner_margin(24.0))
            .show(ctx,|ui| {
                egui::ScrollArea::vertical().show(ui,|ui| {
                    match self.page {
                        Page::Dashboard => self.dashboard(ui),
                        Page::Setup => self.setup(ui),
                        Page::Optimizer => self.optimizer(ui),
                        Page::Power => self.power(ui),
                        Page::Maintenance => self.maintenance(ui),
                        Page::Privacy => self.privacy(ui),
                        Page::About => self.about(ui),
                    }
                    ui.add_space(16.0);
                    egui::Frame::group(ui.style()).fill(egui::Color32::from_rgb(19,19,19)).inner_margin(10.0).show(ui,|ui| {
                        let color = if self.error { egui::Color32::LIGHT_RED } else { egui::Color32::LIGHT_GREEN };
                        ui.label(egui::RichText::new(&self.status).size(11.0).color(color));
                    });
                });
            });
    }
}

impl OrionApp {
    fn dashboard(&mut self, ui: &mut egui::Ui) {
        Self::heading(ui,"System overview","Live readings from this Windows device.");
        let cpu=self.system.global_cpu_usage();
        let used=self.system.used_memory();
        let total=self.system.total_memory();
        let pct=if total>0 { used as f64/total as f64*100.0 } else { 0.0 };
        let disk_total:u64=self.disks.iter().map(|d|d.total_space()).sum();
        let disk_free:u64=self.disks.iter().map(|d|d.available_space()).sum();
        ui.horizontal_wrapped(|ui| {
            metric(ui,"CPU LOAD",format!("{cpu:.1}%"),"Current processor usage");
            metric(ui,"MEMORY",format!("{:.1} GB",gb(used)),&format!("{pct:.1}% of RAM"));
            metric(ui,"STORAGE",format!("{:.1} GB",gb(disk_total.saturating_sub(disk_free))),&format!("{} drives detected",self.disks.len()));
        });
        ui.add_space(20.0);
        egui::Frame::group(ui.style()).fill(egui::Color32::from_rgb(18,18,18)).inner_margin(14.0).show(ui,|ui| {
            ui.label(format!("Windows  ·  {}",System::long_os_version().unwrap_or_else(||"Unknown".into())));
            ui.label(format!("Device  ·  {}",System::host_name().unwrap_or_else(||"Unknown".into())));
            ui.label(format!("CPU  ·  {}",self.system.cpus().first().map(|c|c.brand()).unwrap_or("Unknown")));
            ui.label(format!("Logical processors  ·  {}",self.system.cpus().len()));
            ui.label(format!("Installed RAM  ·  {:.2} GB",gb(total)));
        });
        if Self::button(ui,"Open Task Manager") { let _=Command::new("taskmgr.exe").spawn(); }
    }

    fn setup(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"Welcome to ORION","Pick a starting profile. Nothing is applied without your confirmation.");
        for p in [Preset::Balanced,Preset::Gaming,Preset::High,Preset::Ultimate] {
            egui::Frame::group(ui.style()).fill(if self.preset==p {egui::Color32::from_rgb(39,23,23)} else {egui::Color32::from_rgb(18,18,18)}).inner_margin(12.0).show(ui,|ui| {
                ui.radio_value(&mut self.preset,p,egui::RichText::new(p.label()).strong());
                ui.label(egui::RichText::new(p.description()).size(11.0).color(egui::Color32::LIGHT_GRAY));
            });
        }
        ui.add_space(10.0);
        ui.label(egui::RichText::new("Recommended first: create a Windows restore point. System Protection must already be enabled.").size(11.0).color(egui::Color32::GRAY));
        if Self::button(ui,"Create restore point (UAC prompt)") {
            self.elevated_action("try { Checkpoint-Computer -Description 'ORION restore point' -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop; exit 0 } catch { Write-Error $_; exit 1 }","Restore point creation completed. Windows may enforce a creation interval.");
        }
        if Self::button(ui,"Apply selected profile (UAC prompt)") { self.apply(self.preset); }
        if Self::button(ui,"Open dashboard") { self.page=Page::Dashboard; }
    }

    fn optimizer(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"Optimizer","Guided controls that open native Windows settings.");
        for (label,uri) in [
            ("Game Mode","ms-settings:gaming-gamemode"),
            ("Graphics / GPU preference","ms-settings:display-advancedgraphics"),
            ("Startup apps","ms-settings:startupapps"),
            ("Advanced display / refresh rate","ms-settings:display-advanced"),
            ("Visual effects","ms-settings:easeofaccess-visualeffects"),
            ("Colors / transparency","ms-settings:colors"),
            ("Mouse settings","ms-settings:mousetouchpad"),
        ] {
            if Self::button(ui,label) { self.open_settings(uri); }
        }
        ui.label(egui::RichText::new("XMP/EXPO and Resizable BAR are BIOS/UEFI options. ORION will never flash firmware or change BIOS settings.").size(10.0).color(egui::Color32::GRAY));
    }

    fn power(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"Power plans","Higher performance modes can increase idle power, temperatures and fan noise.");
        for p in [Preset::Balanced,Preset::Gaming,Preset::High,Preset::Ultimate] {
            egui::Frame::group(ui.style()).fill(egui::Color32::from_rgb(18,18,18)).inner_margin(12.0).show(ui,|ui| {
                ui.label(egui::RichText::new(p.label()).strong());
                ui.label(egui::RichText::new(p.description()).size(11.0).color(egui::Color32::GRAY));
                if ui.button(format!("Apply {}",p.label())).clicked() { self.apply(p); }
            });
        }
        ui.add_space(10.0);
        ui.label(egui::RichText::new("Community reports are mixed: Balanced is often preferred on modern Ryzen/X3D and laptops; some users report benefits from custom low-latency plans, but results depend on hardware and workload. ORION does not bundle unsigned third-party power plans or promise FPS gains.").size(11.0));
        if Self::button(ui,"Open Windows power settings") { self.open_settings("ms-settings:powersleep"); }
    }

    fn maintenance(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"Maintenance","Built-in Windows maintenance plus conservative temporary-file cleanup.");
        ui.label("TEMP cleanup only touches the current user's TEMP directory. Locked files are skipped; Downloads, browser data and personal documents are untouched.");
        if Self::button(ui,"Clean user temporary files") { self.clean_temp(); }
        if let Some(n)=self.cleaned { ui.label(format!("Last cleanup removed {n} items.")); }
        if Self::button(ui,"Flush DNS cache (UAC prompt)") { self.elevated_action("ipconfig /flushdns","DNS cache flushed."); }
        ui.add_space(8.0);
        ui.label("DISM and SFC can take a long time. The commands run sequentially in an elevated PowerShell window.");
        if Self::button(ui,"Run DISM + SFC (UAC prompt)") {
            self.elevated_action("DISM.exe /Online /Cleanup-Image /RestoreHealth; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; sfc.exe /scannow; exit $LASTEXITCODE","DISM and SFC completed. Review their output for repair details.");
        }
        if Self::button(ui,"Open Storage settings") { self.open_settings("ms-settings:storagesense"); }
    }

    fn privacy(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"Privacy & Windows","Use supported Windows controls instead of destructive debloat scripts.");
        ui.label(egui::RichText::new("ORION will not disable Defender, firewall, SmartScreen, Windows Update, core services or security mitigations.").color(egui::Color32::from_rgb(230,180,140)));
        for (label,uri) in [
            ("Windows privacy settings","ms-settings:privacy"),
            ("General privacy controls","ms-settings:privacy-general"),
            ("Diagnostics & feedback","ms-settings:privacy-feedback"),
            ("Recall / AI privacy controls (if available)","ms-settings:privacy-recall"),
        ] {
            if Self::button(ui,label) { self.open_settings(uri); }
        }
        ui.label(egui::RichText::new("Windows AI features vary by edition, hardware and region. This release opens Microsoft's own controls rather than removing AI packages or applying undocumented policies that could break Windows.").size(11.0).color(egui::Color32::GRAY));
    }

    fn about(&mut self,ui:&mut egui::Ui) {
        Self::heading(ui,"About ORION","Native Windows control center • Version 0.1.0");
        ui.label("Built with Rust, egui and sysinfo.");
        for item in [
            "No silent changes: actions require a click.",
            "Administrative operations request UAC elevation.",
            "No antivirus, firewall or Windows Update disabling.",
            "No unsigned third-party .pow imports.",
            "No BIOS, firmware, driver or overclock changes.",
            "No cleanup outside the user's TEMP folder.",
        ] { ui.label(format!("• {item}")); }
        ui.add_space(10.0);
        ui.label("This is the first testable foundation release. Validate actions and performance on your own device before relying on them daily.");
    }
}

fn metric(ui:&mut egui::Ui,title:&str,value:String,detail:&str) {
    egui::Frame::group(ui.style()).fill(egui::Color32::from_rgb(19,19,19)).inner_margin(14.0).show(ui,|ui| {
        ui.set_min_width(160.0);
        ui.label(egui::RichText::new(title).size(10.0).color(egui::Color32::GRAY));
        ui.label(egui::RichText::new(value).size(24.0).strong());
        ui.label(egui::RichText::new(detail).size(10.0).color(egui::Color32::from_rgb(184,70,70)));
    });
}
fn gb(n:u64)->f64 { n as f64/1_073_741_824.0 }

fn clean_user_temp(path:&PathBuf)->Result<usize,String> {
    if !path.is_absolute() || !path.exists() || !path.is_dir() { return Err("TEMP path is missing or invalid; nothing was changed.".into()); }
    let actual=fs::canonicalize(path).map_err(|e|e.to_string())?;
    let expected=fs::canonicalize(env::var_os("TEMP").map(PathBuf::from).ok_or("TEMP variable missing")?).map_err(|e|e.to_string())?;
    if actual!=expected { return Err("Safety check stopped cleanup: resolved path does not match TEMP.".into()); }
    let mut count=0;
    for item in fs::read_dir(actual).map_err(|e|e.to_string())? {
        let Ok(item)=item else {continue};
        let p=item.path();
        let result=if item.file_type().map(|t|t.is_dir()&&!t.is_symlink()).unwrap_or(false) { fs::remove_dir_all(p) } else { fs::remove_file(p) };
        if result.is_ok(){count+=1;}
    }
    Ok(count)
}

#[cfg(target_os="windows")]
fn run_elevated(script:&str)->Result<(),String> {
    let bytes:Vec<u8>=script.encode_utf16().flat_map(u16::to_le_bytes).collect();
    let encoded=STANDARD.encode(bytes);
    let launcher=format!("$p=Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -PassThru -ArgumentList '-NoProfile -ExecutionPolicy Bypass -EncodedCommand {encoded}'; exit $p.ExitCode");
    let status=Command::new("powershell.exe").args(["-NoProfile","-ExecutionPolicy","Bypass","-Command",&launcher]).status().map_err(|e|e.to_string())?;
    if status.success(){Ok(())}else{Err("The elevated action failed or the UAC prompt was cancelled. ORION did not report success.".into())}
}
#[cfg(not(target_os="windows"))]
fn run_elevated(_script:&str)->Result<(),String>{Err("This action requires Windows 10/11.".into())}

fn preset_script(p:Preset)->String {
    let (guid,name)=match p {
        Preset::Balanced|Preset::Gaming=>(BALANCED,"Balanced"),
        Preset::High=>(HIGH,"High performance"),
        Preset::Ultimate=>(ULTIMATE,"Ultimate Performance"),
    };
    let mut script=if p==Preset::Balanced||p==Preset::Gaming {
        format!("powercfg /setactive {guid}; if ($LASTEXITCODE -ne 0) {{ exit $LASTEXITCODE }}")
    } else {
        format!("$plans=powercfg /list; $line=$plans | Where-Object {{ $_ -match '{name}' }} | Select-Object -First 1; if (-not $line) {{ $out=powercfg /duplicatescheme {guid}; $line=($out -join ' ') }}; $m=[regex]::Match(($line -join ' '),'[0-9a-fA-F]{{8}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{4}}-[0-9a-fA-F]{{12}}'); if (-not $m.Success) {{ exit 2 }}; powercfg /setactive $m.Value; exit $LASTEXITCODE")
    };
    if p==Preset::Gaming {
        script.push_str("; New-Item -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Name 'AutoGameModeEnabled' -Type DWord -Value 1; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\GameBar' -Name 'AllowAutoGameMode' -Type DWord -Value 1");
    }
    script
}

fn main()->eframe::Result<()> {
    let options=eframe::NativeOptions {
        viewport:egui::ViewportBuilder::default().with_inner_size([1120.0,760.0]).with_min_inner_size([900.0,620.0]).with_title("ORION Optimized"),
        ..Default::default()
    };
    eframe::run_native("ORION Optimized",options,Box::new(|cc|Ok(Box::new(OrionApp::new(cc)))))
}
