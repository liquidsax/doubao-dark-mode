/**
 * 豆包暗黑模式 - Popup Script
 */

const STORAGE_KEY = 'doubao_dark_enabled';
const toggle = document.getElementById('darkToggle');
const statusText = document.getElementById('statusText');

/**
 * 更新界面状态显示
 */
function updateUI(enabled) {
    toggle.checked = enabled;
    statusText.textContent = enabled ? '已启用' : '已关闭';
    statusText.className = 'status ' + (enabled ? 'enabled' : 'disabled');
}

/**
 * 通知所有 doubao.com 标签页切换主题
 */
async function notifyTabs(enabled) {
    try {
        const tabs = await chrome.tabs.query({ url: '*://*.doubao.com/*' });
        for (const tab of tabs) {
            try {
                await chrome.tabs.sendMessage(tab.id, {
                    type: 'TOGGLE_DARK_MODE',
                    enabled: enabled,
                });
            } catch (e) {
                // 标签页可能还没加载完 content script，忽略错误
                console.log(`Tab ${tab.id} not ready:`, e.message);
            }
        }
    } catch (e) {
        console.error('Failed to query tabs:', e);
    }
}

/**
 * 切换开关事件
 */
toggle.addEventListener('change', async () => {
    const enabled = toggle.checked;
    updateUI(enabled);

    // 保存到 storage（会自动通过 onChanged 事件同步到各标签页）
    await chrome.storage.local.set({ [STORAGE_KEY]: enabled });

    // 同时主动发送消息，确保立即生效
    await notifyTabs(enabled);
});

/**
 * 初始化：读取存储的设置
 */
chrome.storage.local.get([STORAGE_KEY], (result) => {
    const enabled = result[STORAGE_KEY] !== undefined ? result[STORAGE_KEY] : true;
    updateUI(enabled);
});
