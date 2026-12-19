export const emulated =
  import.meta.env.DEV && import.meta.env.VITE_EMULATORS === "true";

export const fixtures = import.meta.env.VITE_TEST_FEED === true;

export const pagesBuild = import.meta.env.PROD && import.meta.env.MODE === "pages" && !fixtures;
