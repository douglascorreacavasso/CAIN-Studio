#ifndef Payload
  #define Payload "..\native\dist\CAIN-Studio-R19"
#endif
#ifndef OutDir
  #define OutDir ".\dist"
#endif
#define Version "19.0.0"
[Setup]
AppId=Douglas.CAIN.Studio.Atelie
AppName=CAIN Studio R19
AppVersion={#Version}
AppPublisher=Douglas Correa Cavasso
AppPublisherURL=https://github.com/douglascorreacavasso/CAIN-Studio
AppUpdatesURL=https://github.com/douglascorreacavasso/CAIN-Studio/releases
DefaultDirName={localappdata}\Programs\CAIN Studio R19
DefaultGroupName=CAIN Studio R19
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UsePreviousAppDir=yes
DisableProgramGroupPage=yes
CloseApplications=no
RestartApplications=no
RestartIfNeededByRun=no
Compression=lzma2/fast
SolidCompression=yes
OutputDir={#OutDir}
OutputBaseFilename=CAIN-Studio-R19-Setup-Windows-x64
SetupIconFile=..\native\cain.ico
UninstallDisplayIcon={app}\CAIN-Studio-R19.exe
VersionInfoVersion={#Version}
SetupLogging=yes
WizardStyle=modern
[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"
[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
[Files]
Source: "{#Payload}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "versao.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "Verificar-Atualizacoes.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\HISTORICO-R5-R19.md"; DestDir: "{app}"; Flags: ignoreversion
[Icons]
Name: "{autoprograms}\CAIN Studio R19"; Filename: "{app}\CAIN-Studio-R19.exe"; WorkingDir: "{app}"; Check: not IsQA
Name: "{autoprograms}\CAIN Studio R19 - Verificar atualizações"; Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -File ""{app}\Verificar-Atualizacoes.ps1"""; WorkingDir: "{app}"; IconFilename: "{app}\CAIN-Studio-R19.exe"; Check: not IsQA
Name: "{autodesktop}\CAIN Studio R19"; Filename: "{app}\CAIN-Studio-R19.exe"; WorkingDir: "{app}"; Tasks: desktopicon; Check: not IsQA
[Code]
function IsQA: Boolean;
begin
  Result := ExpandConstant('{param:QA|0}') = '1';
end;
function HasWebView2: Boolean;
var P: String;
begin
  Result := (RegQueryStringValue(HKLM32, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', P) and (P <> '') and (P <> '0.0.0.0')) or
            (RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', P) and (P <> '') and (P <> '0.0.0.0'));
end;
function InitializeSetup: Boolean;
var V: String; OldVersion, NewVersion: Int64;
begin
  Result := False;
  if not HasWebView2 then begin
    MsgBox('Instale o WebView2 Runtime oficial da Microsoft antes de continuar.', mbError, MB_OK);
    Exit;
  end;
  if RegQueryStringValue(HKCU64, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\Douglas.CAIN.Studio.Atelie_is1','DisplayVersion',V) then begin
    if not (StrToVersion(V, OldVersion) and StrToVersion('{#Version}', NewVersion)) then begin
      MsgBox('Versão existente não reconhecida. Atualização recusada.', mbError, MB_OK); Exit;
    end;
    if ComparePackedVersion(OldVersion, NewVersion) > 0 then begin
      MsgBox('Downgrade do canal CAIN Studio não permitido.', mbError, MB_OK); Exit;
    end;
  end;
  Result := True;
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
var D: String;
begin
  D := ExpandConstant('{app}');
  Result := '';
  if DirExists(D) and not FileExists(D+'\CAIN-Studio-R19.exe') then
    Result := 'A pasta de destino já existe e não corresponde ao CAIN Studio R19. Escolha uma pasta nova.';
end;
