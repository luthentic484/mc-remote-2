import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getItemTextureCandidates } from './playerFormat';

describe('getItemTextureCandidates', () => {
  it('routes shulker boxes to 3D Invicons before any flat texture', () => {
    const urls = getItemTextureCandidates('minecraft:red_shulker_box');
    assert.ok(urls[0].includes('minecraft_red_shulker_box.png'));
    assert.equal(urls.some((u) => u.includes('/textures/item/')), false);
  });

  it('routes torch and diamond_block to /block/ without probing /item/', () => {
    const torch = getItemTextureCandidates('minecraft:torch');
    assert.ok(torch[0].endsWith('/textures/block/torch.png'));
    assert.equal(torch.some((u) => u.includes('/textures/item/')), false);

    const diamondBlock = getItemTextureCandidates('minecraft:diamond_block');
    assert.ok(diamondBlock[0].endsWith('/textures/block/diamond_block.png'));
    assert.equal(diamondBlock.some((u) => u.includes('/textures/item/')), false);
  });

  it('aliases enchanted_golden_apple to item/golden_apple.png', () => {
    const urls = getItemTextureCandidates('minecraft:enchanted_golden_apple');
    assert.ok(urls[0].endsWith('/textures/item/golden_apple.png'));
    assert.equal(urls.some((u) => u.includes('/textures/item/enchanted_golden_apple.png')), false);
  });

  it('keeps standard 2D items pointing to /textures/item/', () => {
    const urls = getItemTextureCandidates('minecraft:netherite_sword');
    assert.ok(urls[0].endsWith('/textures/item/netherite_sword.png'));
  });
});
