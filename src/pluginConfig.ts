import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-uav-forecast',
    version: '0.1.2',
    icon: '🚁',
    title: 'UAV Forecast',
    description: 'Weather-only UAV flight suitability checks for a selected Windy map point.',
    author: 'Oliver',
    desktopUI: 'rhpane',
    mobileUI: 'fullscreen',
    desktopWidth: 460,
    addToContextmenu: true,
    listenToSingleclick: true,
    routerPath: '/uav-forecast/:lat?/:lon?',
    private: true,
};

export default config;
