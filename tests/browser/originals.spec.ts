import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const fixture = {board:[2,2,4,0,...Array(12).fill(0)],score:0};

test('2048 merges, undoes, restores progress, pauses and confirms a fresh game',async({page})=>{
 await page.goto('/originals/merge-2048/');
 await page.evaluate(value=>localStorage.setItem('debrix:merge-2048:v1',JSON.stringify(value)),fixture);await page.reload();
 await expect(page.getByTestId('merge-board')).toBeVisible();
 await page.getByRole('button',{name:'Move left',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('4');
 await page.getByRole('button',{name:'Undo move',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('0');
 await page.getByRole('button',{name:'Move left',exact:true}).click();await page.reload();await expect(page.getByTestId('score')).toHaveText('4');
 await page.getByRole('button',{name:'Pause game',exact:true}).click();await expect(page.getByRole('button',{name:'Move left',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Resume game',exact:true}).last().click();
 await page.getByRole('button',{name:'New game',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'Keep playing',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('4');
 await page.getByRole('button',{name:'New game',exact:true}).click();await page.getByRole('button',{name:'Start new game',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('0');
});

test('2048 handles corrupt storage and presents win and loss states',async({page})=>{
 await page.goto('/originals/merge-2048/');await page.evaluate(()=>localStorage.setItem('debrix:merge-2048:v1','{bad'));await page.reload();await expect(page.locator('.merge-tile:not([data-value="0"])')).toHaveCount(2);
 await page.evaluate(()=>localStorage.setItem('debrix:merge-2048:v1',JSON.stringify({board:[2048,2,...Array(14).fill(0)],score:2048})));await page.reload();await expect(page.getByRole('heading',{name:'A lovely little milestone.'})).toBeVisible();await page.getByRole('button',{name:'Keep playing',exact:true}).click();
 await page.evaluate(()=>localStorage.setItem('debrix:merge-2048:v1',JSON.stringify({board:[2,4,2,4,4,2,4,2,2,4,2,4,4,2,4,2],score:16})));await page.reload();await expect(page.getByRole('button',{name:'Play again',exact:true})).toBeVisible();
});

test('2048 board fits narrow screens and passes accessibility checks',async({page})=>{
 await page.setViewportSize({width:320,height:740});await page.goto('/originals/merge-2048/');await expect(page.getByTestId('merge-board')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(results.violations).toEqual([]);
});

test('stack starts, scores a landing, freezes while paused and resets',async({page})=>{
 await page.goto('/originals/perfect-stack/');await page.getByRole('button',{name:'Start stacking',exact:true}).click();await page.getByRole('button',{name:'Drop block',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('1');
 await page.getByRole('button',{name:'Pause game',exact:true}).click();await expect(page.getByRole('button',{name:'Drop block',exact:true})).toBeDisabled();const position=await page.locator('.moving-block').getAttribute('style');await page.waitForTimeout(150);expect(await page.locator('.moving-block').getAttribute('style')).toBe(position);
 await page.getByRole('button',{name:'Resume game',exact:true}).last().click();await page.getByRole('button',{name:'New game',exact:true}).click();await page.getByRole('button',{name:'Start new game',exact:true}).click();await expect(page.getByTestId('score')).toHaveText('0');
 const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(results.violations).toEqual([]);
});
