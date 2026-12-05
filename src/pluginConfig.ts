import type { ExternalPluginConfig } from '@windy/interfaces';

const config = {
    name: 'windy-plugin-uav-forecast',
    version: '0.1.12',
    icon: '🚁',
    title: 'WindyUAV',
    description: 'Weather-only UAV flight suitability checks for a selected Windy map point.',
    homepage: 'https://github.com/aero-oli/WindyUAV#install-in-windy',
    repository: 'https://github.com/aero-oli/WindyUAV',
    author: 'Oliver',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    addToContextmenu: true,
    listenToSingleclick: true,
    routerPath: '/uav-forecast/:lat?/:lon?',
    private: true,
} satisfies ExternalPluginConfig;

export default config;
