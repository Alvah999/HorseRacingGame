import {test,expect} from '@playwright/test';
test('real horse, rider, WASD movement and NPC patrols',async({page})=>{
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='error')console.log('BROWSER ERROR',m.text())});
 await page.goto('/');await expect(page.getByTestId('asset-ready')).toHaveText('Загвар ачаалагдсан',{timeout:90000});await expect(page.getByTestId('rider-ready')).toHaveText('Ready',{timeout:90000});
 await expect(page.locator('canvas')).toBeVisible();await page.getByLabel('World quality').selectOption('low');await expect(page.getByTestId('npc-count')).toHaveText('7',{timeout:60000});
 await page.getByTestId('pause-npcs').click();await expect(page.getByTestId('pause-npcs')).toHaveAttribute('aria-pressed','true');await page.getByTestId('group-view').click();await page.screenshot({path:'test-results/mounted-npcs.png',timeout:30000});await page.getByTestId('ride-mode').click();
 await page.getByLabel('7 морьтон NPC').uncheck();await expect(page.getByTestId('npc-count')).toHaveText('0');
 await page.locator('canvas').click();await page.keyboard.down('w');
 try{await expect.poll(async()=>Number(await page.getByTestId('drive-speed').getAttribute('data-ms')),{timeout:20000}).toBeGreaterThan(1.2);await expect.poll(async()=>Number(await page.getByTestId('drive-distance').getAttribute('data-metres')),{timeout:20000}).toBeGreaterThan(.5);await page.keyboard.down('a');try{await expect.poll(async()=>Number(await page.getByTestId('drive-distance').getAttribute('data-yaw')),{timeout:20000}).toBeGreaterThan(.12)}finally{await page.keyboard.up('a')}}finally{await page.keyboard.up('w')}
 await page.screenshot({path:'test-results/wasd-riding.png',timeout:30000});
 await page.keyboard.down('s');try{await expect.poll(async()=>Number(await page.getByTestId('drive-speed').getAttribute('data-ms')),{timeout:20000}).toBeLessThan(-.2)}finally{await page.keyboard.up('s')}
 await page.getByTestId('inspect-mode').click();await page.getByLabel('Animation clip').selectOption('Gallop');await expect(page.getByTestId('active-clip')).toHaveText('Gallop',{timeout:15000});
 await page.getByTestId('studio-mode').click();await expect(page.getByTestId('studio-mode')).toHaveAttribute('aria-pressed','true');await page.screenshot({path:'test-results/horse-studio.png',timeout:30000});
 expect(errors).toEqual([]);
});
