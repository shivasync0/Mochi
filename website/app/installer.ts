// Only a separately approved public build should set this. Never link test artifacts.
const version = process.env.NEXT_PUBLIC_MOCHI_WINDOWS_VERSION;
export const windowsDownload =
  version && /^\d+\.\d+\.\d+$/.test(version)
    ? "https://github.com/shivasync0/Mochi/releases/download/v" +
      version +
      "/Mochi_" +
      version +
      "_x64-setup.exe"
    : null;
