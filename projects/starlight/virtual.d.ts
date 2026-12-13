// The options of the plugin as the components read them (index.mjs serves this module).
declare module 'virtual:helix-starlight/config' {
  const config: {
    nav: { text: string; link: string }[];
    footer: string | null;
  };
  export default config;
}
