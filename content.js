/**
 * 豆包暗黑模式 - Content Script
 * 通过修改 data-theme 属性切换官方内置暗黑主题
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'doubao_dark_enabled';
  let darkEnabled = true; // 默认开启暗黑模式
  let observer = null;

  /**
   * 设置页面主题
   */
  function setTheme(dark) {
    const theme = dark ? 'dark' : 'light';
    // 尝试在 <html> 上设置
    document.documentElement.setAttribute('data-theme', theme);

    // 有些页面可能在 body 或其他元素上也有 data-theme
    if (document.body) {
      // 查找所有带 data-theme 的元素并统一修改
      const themedElements = document.querySelectorAll('[data-theme]');
      themedElements.forEach(el => {
        el.setAttribute('data-theme', theme);
      });
    }
  }

  /**
   * 启动 MutationObserver，防止页面脚本将主题重置回 light
   */
  function startObserver() {
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver((mutations) => {
      if (!darkEnabled) return;

      for (const mutation of mutations) {
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'data-theme'
        ) {
          const currentTheme = mutation.target.getAttribute('data-theme');
          if (currentTheme !== 'dark') {
            // 页面试图重置主题，我们再改回来
            mutation.target.setAttribute('data-theme', 'dark');
          }
        }
      }
    });

    // 监听 html 元素的属性变化
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    // 页面 body 加载后，也监听 body 及子元素
    const bodyObserver = new MutationObserver(() => {
      if (document.body) {
        bodyObserver.disconnect();
        // 监听 body 上的 data-theme
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['data-theme'],
          subtree: true,
        });
        // body 加载后再次确保主题正确
        if (darkEnabled) {
          setTheme(true);
        }
      }
    });

    bodyObserver.observe(document.documentElement, {
      childList: true,
    });
  }

  /**
   * 停止 MutationObserver
   */
  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  /**
   * 应用当前设置
   */
  function applySettings() {
    if (darkEnabled) {
      setTheme(true);
      startObserver();
    } else {
      stopObserver();
      setTheme(false);
    }
  }

  /**
   * 初始化：从 storage 读取设置
   */
  function init() {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      // 如果没有存储过设置，默认开启（true）
      darkEnabled = result[STORAGE_KEY] !== undefined ? result[STORAGE_KEY] : true;
      applySettings();
    });
  }

  // 监听来自 popup 的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'TOGGLE_DARK_MODE') {
      darkEnabled = message.enabled;
      applySettings();
      sendResponse({ success: true });
    }
    return true;
  });

  // 监听 storage 变化（多标签页同步）
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[STORAGE_KEY]) {
      darkEnabled = changes[STORAGE_KEY].newValue;
      applySettings();
    }
  });

  // 立即尝试设置主题（document_start 阶段）
  // 先尝试直接设置，避免白屏闪烁
  document.documentElement.setAttribute('data-theme', 'dark');

  // DOM 准备好后初始化完整逻辑
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
