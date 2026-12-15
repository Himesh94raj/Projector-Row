import {test,expect} from '@playwright/test';
test('all 120 seats and the last-row camera look-around',async({page})=>{
 await page.goto('/');
 await expect(page.locator('[data-seat]')).toHaveCount(120);
 await page.locator('[data-seat=K12]').click();
 await expect(page.locator('#seat-badge')).toContainText('K12');
 await expect(page.locator('#fallback')).toBeHidden();
 await expect(page.locator('canvas')).toBeFocused();
 await page.waitForFunction(()=>document.querySelector('canvas').width>500);
 // Reduced motion is separately covered; here wait for the eased arrival before comparing pixels.
 await page.waitForTimeout(1050);
 const image=page.locator('canvas');
 const facing=await image.screenshot();
 await page.keyboard.press('ArrowRight');
 await page.keyboard.press('ArrowRight');
 expect((await image.screenshot()).equals(facing)).toBe(false);
 await page.getByRole('button',{name:'Face screen'}).click();
 expect((await image.screenshot()).equals(facing)).toBe(true);
 await page.getByRole('button',{name:'Top view'}).click();
 await expect(page.locator('[data-seat=K12]')).toBeFocused();
 await page.locator('[data-seat=C2]').click();
 await expect(page.getByRole('button',{name:'Unavailable'})).toBeDisabled();
});
test('holds and confirms a demo ticket',async({page})=>{
 await page.goto('/');
 await page.locator('[data-seat=K12]').click();
 await page.getByRole('button',{name:'Add seat'}).click();
 await expect(page.locator('#total')).toHaveText('₹420');
 await page.getByRole('button',{name:'Hold seats'}).click();
 await expect(page.getByRole('status')).toContainText('Held for');
 await page.getByRole('button',{name:'Confirm demo booking'}).click();
 await expect(page.getByRole('dialog')).toContainText('K12');
 await page.getByRole('button',{name:'Back to the cinema'}).click();
 await page.getByRole('button',{name:'Top view'}).click();
 await expect(page.locator('[data-seat=K12]')).toHaveClass(/taken/);
});
test('only one tab can claim a seat and the hold expires',async({page,context})=>{
 const another=await context.newPage();
 await Promise.all([page.goto('/'),another.goto('/')]);
 for(const tab of [page,another]) {
  await tab.locator('[data-seat=F8]').click();await tab.getByRole('button',{name:'Add seat'}).click();
 }
 await Promise.all([page,another].map(tab=>tab.locator('#book').dispatchEvent('click')));
 await expect.poll(async()=>{const s=await Promise.all([page,another].map(t=>t.locator('#book').textContent()));return s.filter(v=>v.includes('Confirm')).length;}).toBe(1);
 const winner=(await page.locator('#book').textContent()).includes('Confirm')?page:another;
 await winner.clock.setFixedTime(Date.now()+301000);
 await expect(winner.getByRole('status')).toContainText('Hold expired');
 await expect(winner.locator('#book')).toContainText('Hold seats');
});
test('mobile retains all seat targets within screen width', async({page})=>{
 await page.setViewportSize({width:360,height:760});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 const first=await page.locator('[data-seat=A1]').boundingBox(), last=await page.locator('[data-seat=K12]').boundingBox();
 expect(first.x).toBeGreaterThan(0);expect(last.x+last.width).toBeLessThan(360);
 await page.locator('[data-seat=K12]').click();
 await expect(page.locator('#seat-badge')).toContainText('K12');
});
test('interactive seat view still works without WebGL',async({page})=>{
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...settings){
   return type.startsWith('webgl')?null:original.call(this,type,...settings);
  };
 });
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await page.locator('[data-seat=K12]').click();
 await expect(page.locator('#seat-badge')).toContainText('Compatibility view');
 const image=page.locator('.soft-view');
 await expect(image).toBeVisible();
 const facing=await image.screenshot();
 await page.getByRole('button',{name:'Look right'}).click();
 expect((await image.screenshot()).equals(facing)).toBe(false);
 await expect(page.locator('#fallback')).toBeHidden();
});
