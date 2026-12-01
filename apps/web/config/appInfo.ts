import { version } from '../../../package.json';

/** The only version shown in the app. package.json, Cargo.toml and tauri.conf.json are kept equal by a test. */
export const APP_VERSION: string = version;
