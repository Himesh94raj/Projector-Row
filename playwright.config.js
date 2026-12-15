import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',workers:1,
  use:{baseURL:'http://127.0.0.1:4173', headless:true,launchOptions:{
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl']
  }},
  webServer:{command:'npm run preview -- --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}
});
