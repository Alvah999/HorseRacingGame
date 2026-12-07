import {test,expect} from '@playwright/test';
test('competitive race countdown, competitors, progress and sprint',async({page})=>{
 test.setTimeout(240000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='error')console.log('BROWSER ERROR',m.text())});
 await page.goto('/');await expect(page.getByTestId('asset-ready')).toHaveText('Загвар ачаалагдсан',{timeout:90000});
 await page.getByLabel('World quality').selectOption('low');await page.getByLabel('7 морьтон NPC').uncheck();await page.getByTestId('enter-race').click();
 await expect(page.getByTestId('race-phase')).toHaveText('ready',{timeout:90000});await expect(page.getByTestId('race-standings').locator('.race-row')).toHaveCount(8);
 await expect(page.getByTestId('race-distance')).toHaveAttribute('data-metres','0');await page.getByTestId('start-race').click();await expect(page.getByTestId('race-phase')).toHaveText('countdown',{timeout:15000});
 await expect(page.getByTestId('race-phase')).toHaveText('running',{timeout:90000});await page.locator('canvas').click();
 await page.keyboard.down('w');await page.keyboard.down('Shift');
 try{await expect.poll(async()=>Number(await page.getByTestId('race-distance').getAttribute('data-metres')),{timeout:35000}).toBeGreaterThan(4);await expect.poll(async()=>Number(await page.getByTestId('race-stamina').getAttribute('data-value')),{timeout:35000}).toBeLessThan(99)}finally{await page.keyboard.up('Shift');await page.keyboard.up('w')}
 await page.screenshot({path:'test-results/competitive-race.png',timeout:30000});
 await page.getByTestId('restart-race').click();await expect(page.getByTestId('race-phase')).toHaveText('ready',{timeout:60000});await expect(page.getByTestId('race-stamina')).toHaveAttribute('data-value','100');await expect(page.getByTestId('race-distance')).toHaveAttribute('data-metres','0');
 await page.getByTestId('exit-race').click();await expect(page.getByTestId('enter-race')).toBeEnabled();expect(errors).toEqual([]);
});
