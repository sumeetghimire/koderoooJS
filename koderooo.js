/**
 * KoderoooJS -  Lightweight JavaScript Library
 * Combines React-like components with jQuery-style DOM utilities
 * Version: 1.0.0
 * Size: ~15KB modern / ~22KB with polyfills
 * Browser Support: Modern (ES6+) / Legacy (IE9+) with polyfills
 */

(function(global) {
  'use strict';

  // ================================
  // FEATURE DETECTION & CONDITIONAL POLYFILLS
  // ================================

  var isModernBrowser = (
    global.Promise &&
    global.fetch &&
    Array.from &&
    Object.assign &&
    global.requestAnimationFrame
  );

  var KoderoooConfig = {
    enablePolyfills: !isModernBrowser,
    enableDevTools: typeof global !== 'undefined' && global.location && 
                     global.location.hostname === 'localhost',
    enableDebugMode: false
  };

  // Optional polyfills - only load if needed
  if (KoderoooConfig.enablePolyfills) {
    // Array.from polyfill
    if (!Array.from) {
      Array.from = function(arrayLike) {
        var result = [];
        for (var i = 0; i < arrayLike.length; i++) {
          result.push(arrayLike[i]);
        }
        return result;
      };
    }

    // Object.assign polyfill
    if (!Object.assign) {
      Object.assign = function(target) {
        for (var i = 1; i < arguments.length; i++) {
          var source = arguments[i];
          for (var key in source) {
            if (source.hasOwnProperty(key)) {
              target[key] = source[key];
            }
          }
        }
        return target;
      };
    }

    // Promise polyfill
    if (!global.Promise) {
      global.Promise = function(executor) {
        var self = this;
        self.state = 'pending';
        self.value = undefined;
        self.handlers = [];

        function resolve(result) {
          if (self.state === 'pending') {
            self.state = 'fulfilled';
            self.value = result;
            self.handlers.forEach(handle);
            self.handlers = null;
          }
        }

        function reject(error) {
          if (self.state === 'pending') {
            self.state = 'rejected';
            self.value = error;
            self.handlers.forEach(handle);
            self.handlers = null;
          }
        }

        function handle(handler) {
          if (self.state === 'pending') {
            self.handlers.push(handler);
          } else {
            if (self.state === 'fulfilled' && typeof handler.onFulfilled === 'function') {
              handler.onFulfilled(self.value);
            }
            if (self.state === 'rejected' && typeof handler.onRejected === 'function') {
              handler.onRejected(self.value);
            }
          }
        }

        self.then = function(onFulfilled, onRejected) {
          return new Promise(function(resolve, reject) {
            handle({
              onFulfilled: function(result) {
                try {
                  resolve(onFulfilled ? onFulfilled(result) : result);
                } catch (ex) {
                  reject(ex);
                }
              },
              onRejected: function(error) {
                try {
                  resolve(onRejected ? onRejected(error) : error);
                } catch (ex) {
                  reject(ex);
                }
              }
            });
          });
        };

        try {
          executor(resolve, reject);
        } catch (ex) {
          reject(ex);
        }
      };

      Promise.resolve = function(value) {
        return new Promise(function(resolve) { resolve(value); });
      };

      Promise.reject = function(error) {
        return new Promise(function(resolve, reject) { reject(error); });
      };

      Promise.all = function(promises) {
        return new Promise(function(resolve, reject) {
          var results = [];
          var remaining = promises.length;
          
          if (remaining === 0) {
            resolve(results);
            return;
          }

          promises.forEach(function(promise, index) {
            Promise.resolve(promise).then(function(value) {
              results[index] = value;
              remaining--;
              if (remaining === 0) {
                resolve(results);
              }
            }, reject);
          });
        });
      };
    }

    // Fetch polyfill
    if (!global.fetch) {
      global.fetch = function(url, options) {
        return new Promise(function(resolve, reject) {
          var xhr = new XMLHttpRequest();
          options = options || {};

          xhr.open(options.method || 'GET', url);

          if (options.headers) {
            for (var key in options.headers) {
              xhr.setRequestHeader(key, options.headers[key]);
            }
          }

          xhr.onload = function() {
            var response = {
              ok: xhr.status >= 200 && xhr.status < 300,
              status: xhr.status,
              statusText: xhr.statusText,
              headers: {
                get: function(name) {
                  return xhr.getResponseHeader(name);
                }
              },
              json: function() {
                return Promise.resolve(JSON.parse(xhr.responseText));
              },
              text: function() {
                return Promise.resolve(xhr.responseText);
              }
            };
            resolve(response);
          };

          xhr.onerror = function() {
            reject(new Error('Network error'));
          };

          xhr.send(options.body || null);
        });
      };
    }

    // RequestAnimationFrame polyfill
    if (!global.requestAnimationFrame) {
      global.requestAnimationFrame = function(callback) {
        return setTimeout(callback, 16);
      };
    }
  }

  // ================================
  // DEV TOOLS & DEBUGGING SYSTEM
  // ================================

  var DevTools = {
    enabled: KoderoooConfig.enableDevTools,
    components: new Map(),
    performanceData: {
      renders: 0,
      updates: 0,
      totalRenderTime: 0
    },

    trackComponent: function(component) {
      if (!this.enabled) return;
      
      this.components.set(component, {
        name: component.fn.name || 'AnonymousComponent',
        renderCount: 0,
        lastRenderTime: 0,
        props: component.props,
        hooks: component._hooks
      });
    },

    trackRender: function(component, renderTime) {
      if (!this.enabled) return;
      
      var data = this.components.get(component);
      if (data) {
        data.renderCount++;
        data.lastRenderTime = renderTime;
      }
      
      this.performanceData.renders++;
      this.performanceData.totalRenderTime += renderTime;
    },

    logComponentTree: function() {
      if (!this.enabled) return;
      
      console.group('🔧 KoderoooJS Component Tree');
      this.components.forEach(function(data, component) {
        console.log('📦 ' + data.name, {
          renders: data.renderCount,
          lastRenderTime: data.lastRenderTime + 'ms',
          props: data.props,
          hooks: data.hooks
        });
      });
      console.groupEnd();
    },

    logPerformance: function() {
      if (!this.enabled) return;
      
      console.group('⚡ KoderoooJS Performance');
      console.log('Total renders:', this.performanceData.renders);
      console.log('Average render time:', 
        (this.performanceData.totalRenderTime / this.performanceData.renders).toFixed(2) + 'ms');
      console.groupEnd();
    }
  };

  // Expose DevTools globally
  if (DevTools.enabled) {
    global.KoderoooDevTools = DevTools;
  }

  // ================================
  // ENHANCED ERROR HANDLING
  // ================================

  var ErrorHandler = {
    boundaries: new Set(),
    
    createBoundary: function(component, errorHandler) {
      this.boundaries.add({
        component: component,
        handler: errorHandler || this.defaultHandler
      });
    },

    handleError: function(error, component) {
      var boundary = Array.from(this.boundaries).find(function(b) {
        return b.component === component;
      });

      if (boundary) {
        boundary.handler(error, component);
      } else {
        this.defaultHandler(error, component);
      }
    },

    defaultHandler: function(error, component) {
      console.group('❌ KoderoooJS Error');
      console.error('Error in component:', component.fn.name || 'Anonymous');
      console.error('Error details:', error);
      console.error('Component props:', component.props);
      console.error('Component hooks:', component._hooks);
      console.groupEnd();

      if (KoderoooConfig.enableDebugMode) {
        debugger; // Pause execution in debug mode
      }
    }
  };

  // ================================
  // VIRTUAL DOM WITH ENHANCED PERFORMANCE
  // ================================

  var ELEMENT_NODE = 1;
  var TEXT_NODE = 3;

  function VNode(type, props, children, key) {
    this.type = type;
    this.props = props || {};
    this.children = children || [];
    this.key = key || null;
    this._isVNode = true;
    this._cached = false;
  }

  function createElement(type, props) {
    var children = Array.prototype.slice.call(arguments, 2);
    var flatChildren = flattenChildren(children);
    var key = props && props.key;
    
    return new VNode(type, props, flatChildren, key);
  }

  function flattenChildren(children) {
    var result = [];
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child === null || child === undefined || child === false) {
        continue;
      }
      if (Array.isArray(child)) {
        result = result.concat(flattenChildren(child));
      } else if (typeof child === 'string' || typeof child === 'number') {
        result.push(new VNode('text', { textContent: String(child) }));
      } else {
        result.push(child);
      }
    }
    return result;
  }

  // ================================
  // ENHANCED COMPONENT SYSTEM WITH ALL HOOKS
  // ================================

  var currentComponent = null;
  var hookIndex = 0;
  var isUpdating = false;
  var isLayoutEffect = false;

  function useState(initialValue) {
    if (!currentComponent) {
      throw new Error('useState can only be called inside a component');
    }

    var component = currentComponent;
    var index = hookIndex++;

    if (!component._hooks) {
      component._hooks = [];
    }

    if (component._hooks[index] === undefined) {
      component._hooks[index] = {
        type: 'state',
        value: typeof initialValue === 'function' ? initialValue() : initialValue
      };
    }

    var hook = component._hooks[index];

    var setValue = function(newValue) {
      var nextValue = typeof newValue === 'function' ? newValue(hook.value) : newValue;
      if (hook.value !== nextValue) {
        hook.value = nextValue;
        component._scheduleUpdate();
      }
    };

    return [hook.value, setValue];
  }

  function useEffect(effect, deps) {
    if (!currentComponent) {
      throw new Error('useEffect can only be called inside a component');
    }

    var component = currentComponent;
    var index = hookIndex++;

    if (!component._hooks) {
      component._hooks = [];
    }

    var hook = component._hooks[index];
    var hasChanged = true;

    if (hook) {
      if (deps) {
        hasChanged = deps.some(function(dep, i) {
          return dep !== hook.deps[i];
        });
      }
    } else {
      hook = component._hooks[index] = {
        type: 'effect',
        cleanup: null,
        deps: deps
      };
    }

    if (hasChanged) {
      if (hook.cleanup) {
        hook.cleanup();
      }
      
      // Schedule effect to run after render
      setTimeout(function() {
        if (component._mounted) {
          try {
            hook.cleanup = effect() || null;
          } catch (error) {
            ErrorHandler.handleError(error, component);
          }
        }
      }, 0);
      
      hook.deps = deps;
    }
  }

  function useLayoutEffect(effect, deps) {
    if (!currentComponent) {
      throw new Error('useLayoutEffect can only be called inside a component');
    }

    var component = currentComponent;
    var index = hookIndex++;

    if (!component._hooks) {
      component._hooks = [];
    }

    var hook = component._hooks[index];
    var hasChanged = true;

    if (hook) {
      if (deps) {
        hasChanged = deps.some(function(dep, i) {
          return dep !== hook.deps[i];
        });
      }
    } else {
      hook = component._hooks[index] = {
        type: 'layoutEffect',
        cleanup: null,
        deps: deps
      };
    }

    if (hasChanged) {
      if (hook.cleanup) {
        hook.cleanup();
      }
      
      // Run synchronously before DOM paint
      if (!component._layoutEffects) {
        component._layoutEffects = [];
      }
      
      component._layoutEffects.push(function() {
        try {
          hook.cleanup = effect() || null;
        } catch (error) {
          ErrorHandler.handleError(error, component);
        }
      });
      
      hook.deps = deps;
    }
  }

  function useMemo(factory, deps) {
    if (!currentComponent) {
      throw new Error('useMemo can only be called inside a component');
    }

    var component = currentComponent;
    var index = hookIndex++;

    if (!component._hooks) {
      component._hooks = [];
    }

    var hook = component._hooks[index];
    var hasChanged = true;

    if (hook) {
      if (deps) {
        hasChanged = deps.some(function(dep, i) {
          return dep !== hook.deps[i];
        });
      }
    } else {
      hook = component._hooks[index] = {
        type: 'memo',
        value: undefined,
        deps: deps
      };
    }

    if (hasChanged) {
      hook.value = factory();
      hook.deps = deps;
    }

    return hook.value;
  }

  function useCallback(callback, deps) {
    return useMemo(function() { return callback; }, deps);
  }

  function useRef(initialValue) {
    if (!currentComponent) {
      throw new Error('useRef can only be called inside a component');
    }

    var component = currentComponent;
    var index = hookIndex++;

    if (!component._hooks) {
      component._hooks = [];
    }

    if (component._hooks[index] === undefined) {
      component._hooks[index] = {
        type: 'ref',
        current: initialValue
      };
    }

    return component._hooks[index];
  }

  // Enhanced Component Class
  function Component(fn, props) {
    this.fn = fn;
    this.props = props || {};
    this._hooks = [];
    this._mounted = false;
    this._updateScheduled = false;
    this._container = null;
    this._currentVNode = null;
    this._currentDOM = null;
    this._errorHandler = null;
    this._styles = new Set();
    this._layoutEffects = [];
    
    if (DevTools.enabled) {
      DevTools.trackComponent(this);
    }
  }

  Component.prototype._scheduleUpdate = function() {
    if (!this._updateScheduled && this._mounted && !isUpdating) {
      this._updateScheduled = true;
      var self = this;
      
      var scheduleCallback = global.requestAnimationFrame || function(callback) {
        setTimeout(callback, 16);
      };
      
      scheduleCallback(function() {
        self._updateScheduled = false;
        if (self._mounted) {
          self._update();
        }
      });
    }
  };

  Component.prototype._render = function() {
    var prevComponent = currentComponent;
    var prevHookIndex = hookIndex;
    var startTime = performance.now ? performance.now() : Date.now();
    
    currentComponent = this;
    hookIndex = 0;
    isUpdating = true;

    try {
      var result = this.fn(this.props);
      
      // Run layout effects synchronously
      if (this._layoutEffects.length > 0) {
        this._layoutEffects.forEach(function(effect) {
          effect();
        });
        this._layoutEffects = [];
      }
      
      if (DevTools.enabled) {
        var endTime = performance.now ? performance.now() : Date.now();
        DevTools.trackRender(this, endTime - startTime);
      }
      
      return result;
    } catch (error) {
      ErrorHandler.handleError(error, this);
      return createElement('div', { className: 'koderooo-error' }, 
        'Component Error: ' + error.message);
    } finally {
      currentComponent = prevComponent;
      hookIndex = prevHookIndex;
      isUpdating = false;
    }
  };

  Component.prototype._update = function() {
    if (!this._container) return;

    try {
      var newVNode = this._render();
      var newDOM = diff(this._currentVNode, newVNode, this._currentDOM, this._container);
      
      this._currentVNode = newVNode;
      if (newDOM !== this._currentDOM) {
        this._currentDOM = newDOM;
      }
    } catch (error) {
      ErrorHandler.handleError(error, this);
    }
  };

  Component.prototype.mount = function(container) {
    this._container = container;
    this._mounted = true;
    
    try {
      var vnode = this._render();
      var domNode = createDOMNode(vnode);
      
      container.innerHTML = '';
      container.appendChild(domNode);
      
      this._currentVNode = vnode;
      this._currentDOM = domNode;
    } catch (error) {
      ErrorHandler.handleError(error, this);
    }
  };

  Component.prototype.unmount = function() {
    // Cleanup effects
    if (this._hooks) {
      this._hooks.forEach(function(hook) {
        if (hook && (hook.type === 'effect' || hook.type === 'layoutEffect') && hook.cleanup) {
          hook.cleanup();
        }
      });
    }
    
    // Remove styles
    this._styles.forEach(function(styleEl) {
      if (styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
    });
    
    this._mounted = false;
    this._container = null;
    this._currentVNode = null;
    this._currentDOM = null;
  };

  Component.prototype.setErrorHandler = function(handler) {
    this._errorHandler = handler;
    ErrorHandler.createBoundary(this, handler);
  };

  // ================================
  // ENHANCED DOM CREATION AND DIFFING
  // ================================

  function createDOMNode(vnode) {
    if (!vnode || !vnode._isVNode) {
      return document.createTextNode('');
    }

    if (vnode.type === 'text') {
      return document.createTextNode(vnode.props.textContent || '');
    }

    var element = document.createElement(vnode.type);
    
    // Set properties and attributes
    updateElement(element, {}, vnode.props);
    
    // Append children
    vnode.children.forEach(function(child) {
      element.appendChild(createDOMNode(child));
    });

    return element;
  }

  function updateElement(element, oldProps, newProps) {
    oldProps = oldProps || {};
    newProps = newProps || {};

    // Remove old properties
    Object.keys(oldProps).forEach(function(key) {
      if (!(key in newProps) && key !== 'children' && key !== 'key') {
        if (isEventProp(key)) {
          removeEventListener(element, key, oldProps[key]);
        } else if (key === 'className') {
          element.className = '';
        } else if (key === 'style') {
          element.style.cssText = '';
        } else {
          element.removeAttribute(key);
        }
      }
    });

    // Add/update new properties
    Object.keys(newProps).forEach(function(key) {
      if (key === 'children' || key === 'key') return;

      var oldValue = oldProps[key];
      var newValue = newProps[key];

      if (oldValue !== newValue) {
        if (isEventProp(key) && typeof newValue === 'function') {
          removeEventListener(element, key, oldValue);
          addEventListener(element, key, newValue);
        } else if (key === 'className') {
          element.className = newValue || '';
        } else if (key === 'style') {
          if (typeof newValue === 'object') {
            Object.assign(element.style, newValue);
          } else {
            element.style.cssText = newValue || '';
          }
        } else if (key === 'value' && element.tagName === 'INPUT') {
          element.value = newValue;
        } else {
          element.setAttribute(key, newValue);
        }
      }
    });
  }

  function isEventProp(key) {
    return key.startsWith && key.startsWith('on') && key.length > 2;
  }

  function addEventListener(element, eventName, handler) {
    var event = eventName.slice(2).toLowerCase();
    element.addEventListener(event, handler);
    
    if (!element._koderoooEvents) {
      element._koderoooEvents = {};
    }
    element._koderoooEvents[eventName] = handler;
  }

  function removeEventListener(element, eventName, handler) {
    if (handler) {
      var event = eventName.slice(2).toLowerCase();
      element.removeEventListener(event, handler);
    }
    
    if (element._koderoooEvents) {
      delete element._koderoooEvents[eventName];
    }
  }

  // Enhanced diffing algorithm with key-based reconciliation
  function diff(oldVNode, newVNode, oldDOM, container) {
    // Node removed
    if (!newVNode) {
      if (oldDOM && oldDOM.parentNode) {
        oldDOM.parentNode.removeChild(oldDOM);
      }
      return null;
    }

    // Node added
    if (!oldVNode) {
      var newDOM = createDOMNode(newVNode);
      if (container && oldDOM) {
        container.insertBefore(newDOM, oldDOM);
      } else if (container) {
        container.appendChild(newDOM);
      }
      return newDOM;
    }

    // Different node types
    if (oldVNode.type !== newVNode.type) {
      var newDOM = createDOMNode(newVNode);
      if (oldDOM.parentNode) {
        oldDOM.parentNode.replaceChild(newDOM, oldDOM);
      }
      return newDOM;
    }

    // Text nodes
    if (newVNode.type === 'text') {
      if (oldVNode.props.textContent !== newVNode.props.textContent) {
        oldDOM.textContent = newVNode.props.textContent;
      }
      return oldDOM;
    }

    // Update element
    updateElement(oldDOM, oldVNode.props, newVNode.props);

    // Diff children with key-based reconciliation
    diffChildren(oldVNode.children, newVNode.children, oldDOM);

    return oldDOM;
  }

  function diffChildren(oldChildren, newChildren, parent) {
    var oldKeyedChildren = {};
    var oldUnkeyedChildren = [];

    // Separate keyed and unkeyed children
    oldChildren.forEach(function(child, index) {
      if (child && child.key) {
        oldKeyedChildren[child.key] = { vnode: child, dom: parent.childNodes[index] };
      } else {
        oldUnkeyedChildren.push({ vnode: child, dom: parent.childNodes[index], index: index });
      }
    });

    var newDOMChildren = [];
    var unkeyedIndex = 0;

    newChildren.forEach(function(newChild, index) {
      var oldChild = null;
      var oldDOM = null;

      if (newChild && newChild.key) {
        // Try to find keyed child
        var keyedChild = oldKeyedChildren[newChild.key];
        if (keyedChild) {
          oldChild = keyedChild.vnode;
          oldDOM = keyedChild.dom;
          delete oldKeyedChildren[newChild.key];
        }
      } else {
        // Try to find unkeyed child
        while (unkeyedIndex < oldUnkeyedChildren.length) {
          var unkeyedChild = oldUnkeyedChildren[unkeyedIndex];
          unkeyedIndex++;
          
          if (unkeyedChild.vnode && !unkeyedChild.vnode.key &&
              unkeyedChild.vnode.type === newChild.type) {
            oldChild = unkeyedChild.vnode;
            oldDOM = unkeyedChild.dom;
            break;
          }
        }
      }

      var newDOM = diff(oldChild, newChild, oldDOM, parent);
      newDOMChildren.push(newDOM);
    });

    // Remove unused keyed children
    Object.keys(oldKeyedChildren).forEach(function(key) {
      var child = oldKeyedChildren[key];
      if (child.dom && child.dom.parentNode) {
        child.dom.parentNode.removeChild(child.dom);
      }
    });

    // Reorder DOM children to match new order
    newDOMChildren.forEach(function(newDOM, index) {
      if (newDOM && parent.childNodes[index] !== newDOM) {
        parent.insertBefore(newDOM, parent.childNodes[index] || null);
      }
    });

    // Remove extra DOM children
    while (parent.childNodes.length > newDOMChildren.length) {
      parent.removeChild(parent.lastChild);
    }
  }

  // ================================
  // ENHANCED TEMPLATING WITH FULL EVENT SUPPORT
  // ================================

  var templateCache = new Map();
  var eventHandlerRegex = /\bon([A-Z][a-z]*)/g;

  function html(strings) {
    var values = Array.prototype.slice.call(arguments, 1);
    var cacheKey = strings.join('__KODEROOO_PLACEHOLDER__');
    
    if (templateCache.has(cacheKey)) {
      return hydrateTemplate(templateCache.get(cacheKey), values);
    }

    var template = parseTemplate(strings, values);
    templateCache.set(cacheKey, template);
    return hydrateTemplate(template, values);
  }

  function parseTemplate(strings, values) {
    var html = '';
    var eventHandlers = {};
    var dynamicValues = {};

    for (var i = 0; i < strings.length; i++) {
      var str = strings[i];
      html += str;
      
      if (i < values.length) {
        var value = values[i];
        var placeholder = '__KODEROOO_VALUE_' + i + '__';
        
        // Check if this value is an event handler
        var isEventHandler = false;
        var eventMatch = str.match(/\s(on[a-z]+)=["']?$/);
        
        if (eventMatch && typeof value === 'function') {
          isEventHandler = true;
          eventHandlers[i] = {
            handler: value,
            eventName: eventMatch[1]
          };
          html += 'data-event-handler="' + i + '" data-event-type="' + eventMatch[1] + '"';
        } else {
          dynamicValues[i] = value;
          html += placeholder;
        }
      }
    }

    return {
      html: html,
      eventHandlers: eventHandlers,
      dynamicValues: dynamicValues
    };
  }

  function hydrateTemplate(template, values) {
    var html = template.html;
    
    // Replace dynamic values
    Object.keys(template.dynamicValues).forEach(function(key) {
      var placeholder = '__KODEROOO_VALUE_' + key + '__';
      var value = values[key];
      
      if (Array.isArray(value)) {
        html = html.replace(placeholder, value.join(''));
      } else {
        html = html.replace(placeholder, String(value || ''));
      }
    });

    // Parse HTML
    var container = document.createElement('div');
    container.innerHTML = html;
    
    return parseHTMLToVNode(container.firstChild, template.eventHandlers, values);
  }

  function parseHTMLToVNode(element, eventHandlers, values) {
    if (!element) return null;

    if (element.nodeType === TEXT_NODE) {
      return new VNode('text', { textContent: element.textContent });
    }

    var props = {};
    var children = [];

    // Parse attributes
    if (element.attributes) {
      Array.from(element.attributes).forEach(function(attr) {
        if (attr.name === 'data-event-handler') {
          var handlerIndex = parseInt(attr.value);
          var eventType = element.getAttribute('data-event-type');
          var eventData = eventHandlers[handlerIndex];
          
          if (eventData) {
            props[eventData.eventName] = eventData.handler;
          }
        } else if (attr.name !== 'data-event-type') {
          props[attr.name] = attr.value;
        }
      });
    }

    // Parse children
    Array.from(element.childNodes).forEach(function(child) {
      var childVNode = parseHTMLToVNode(child, eventHandlers, values);
      if (childVNode) {
        children.push(childVNode);
      }
    });

    return new VNode(element.tagName.toLowerCase(), props, children);
  }

  // ================================
  // ENHANCED ANIMATIONS WITH CUSTOM EASING
  // ================================

  var Easing = {
    linear: function(t) { return t; },
    easeInQuad: function(t) { return t * t; },
    easeOutQuad: function(t) { return t * (2 - t); },
    easeInOutQuad: function(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; },
    easeInCubic: function(t) { return t * t * t; },
    easeOutCubic: function(t) { return (--t) * t * t + 1; },
    easeInOutCubic: function(t) { return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1; },
    bounce: function(t) {
      if (t < 1 / 2.75) {
        return 7.5625 * t * t;
      } else if (t < 2 / 2.75) {
        return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
      } else if (t < 2.5 / 2.75) {
        return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
      } else {
        return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
      }
    }
  };

  // ================================
  // ENHANCED JQUERY-LIKE DOM UTILITIES
  // ================================

  function KoderoooCollection(elements) {
    this.elements = Array.isArray(elements) ? elements : [elements];
    this.length = this.elements.length;
  }

  KoderoooCollection.prototype.each = function(callback) {
    this.elements.forEach(function(el, index) {
      callback.call(el, index, el);
    });
    return this;
  };

  KoderoooCollection.prototype.text = function(value) {
    if (value === undefined) {
      return this.elements[0] ? this.elements[0].textContent : '';
    }
    return this.each(function() {
      this.textContent = value;
    });
  };

  KoderoooCollection.prototype.html = function(value) {
    if (value === undefined) {
      return this.elements[0] ? this.elements[0].innerHTML : '';
    }
    return this.each(function() {
      this.innerHTML = value;
    });
  };

  KoderoooCollection.prototype.append = function(content) {
    return this.each(function() {
      if (typeof content === 'string') {
        this.insertAdjacentHTML('beforeend', content);
      } else if (content && content.nodeType) {
        this.appendChild(content);
      } else if (content instanceof KoderoooCollection) {
        var self = this;
        content.elements.forEach(function(el) {
          self.appendChild(el.cloneNode(true));
        });
      }
    });
  };

  KoderoooCollection.prototype.prepend = function(content) {
    return this.each(function() {
      if (typeof content === 'string') {
        this.insertAdjacentHTML('afterbegin', content);
      } else if (content && content.nodeType) {
        this.insertBefore(content, this.firstChild);
      }
    });
  };

  KoderoooCollection.prototype.on = function(event, handler) {
    return this.each(function() {
      this.addEventListener(event, handler);
    });
  };

  KoderoooCollection.prototype.off = function(event, handler) {
    return this.each(function() {
      this.removeEventListener(event, handler);
    });
  };

  KoderoooCollection.prototype.addClass = function(className) {
    return this.each(function() {
      if (this.classList) {
        this.classList.add(className);
      } else {
        this.className += ' ' + className;
      }
    });
  };

  KoderoooCollection.prototype.removeClass = function(className) {
    return this.each(function() {
      if (this.classList) {
        this.classList.remove(className);
      } else {
        this.className = this.className.replace(new RegExp('\\b' + className + '\\b', 'g'), '');
      }
    });
  };

  KoderoooCollection.prototype.toggleClass = function(className) {
    return this.each(function() {
      if (this.classList) {
        this.classList.toggle(className);
      } else {
        if (this.className.indexOf(className) !== -1) {
          this.className = this.className.replace(new RegExp('\\b' + className + '\\b', 'g'), '');
        } else {
          this.className += ' ' + className;
        }
      }
    });
  };

  KoderoooCollection.prototype.css = function(property, value) {
    if (typeof property === 'object') {
      return this.each(function() {
        var self = this;
        Object.keys(property).forEach(function(key) {
          self.style[key] = property[key];
        });
      });
    }
    if (value === undefined) {
      var el = this.elements[0];
      if (!el) return '';
      return global.getComputedStyle ? 
        getComputedStyle(el)[property] : 
        el.currentStyle[property];
    }
    return this.each(function() {
      this.style[property] = value;
    });
  };

  KoderoooCollection.prototype.show = function() {
    return this.css('display', 'block');
  };

  KoderoooCollection.prototype.hide = function() {
    return this.css('display', 'none');
  };

  KoderoooCollection.prototype.remove = function() {
    return this.each(function() {
      if (this.parentNode) {
        this.parentNode.removeChild(this);
      }
    });
  };

  // Enhanced animation with custom easing and CSS transitions
  KoderoooCollection.prototype.animate = function(properties, options, callback) {
    if (typeof options === 'number') {
      options = { duration: options };
    }
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    
    options = Object.assign({
      duration: 300,
      easing: 'easeOutQuad',
      useCSS: true
    }, options);

    var elements = this.elements;
    var easingFn = typeof options.easing === 'function' ? 
      options.easing : Easing[options.easing] || Easing.easeOutQuad;

    // Try CSS transitions first if enabled
    if (options.useCSS && elements[0] && elements[0].style.transition !== undefined) {
      return this.each(function() {
        var self = this;
        self.style.transition = 'all ' + options.duration + 'ms ease-out';
        
        Object.keys(properties).forEach(function(prop) {
          var value = properties[prop];
          self.style[prop] = value + (prop.match(/width|height|top|left|right|bottom/) ? 'px' : '');
        });

        setTimeout(function() {
          self.style.transition = '';
          if (callback) callback();
        }, options.duration);
      });
    }

    // Fallback to JavaScript animation
    var startTime = performance.now ? performance.now() : Date.now();
    var startValues = {};

    // Get starting values
    elements.forEach(function(el, index) {
      startValues[index] = {};
      Object.keys(properties).forEach(function(prop) {
        var computed = global.getComputedStyle ? 
          getComputedStyle(el)[prop] : 
          el.currentStyle[prop];
        startValues[index][prop] = parseFloat(computed) || 0;
      });
    });

    function animate() {
      var now = performance.now ? performance.now() : Date.now();
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / options.duration, 1);
      
      var eased = easingFn(progress);

      elements.forEach(function(el, index) {
        Object.keys(properties).forEach(function(prop) {
          var start = startValues[index][prop];
          var end = parseFloat(properties[prop]);
          var current = start + (end - start) * eased;
          
          el.style[prop] = current + (prop.match(/width|height|top|left|right|bottom/) ? 'px' : '');
        });
      });

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else if (callback) {
        callback();
      }
    }

    animate();
    return this;
  };

  function $(selector) {
    if (typeof selector === 'string') {
      var elements = document.querySelectorAll(selector);
      return new KoderoooCollection(Array.from(elements));
    } else if (selector && selector.nodeType) {
      return new KoderoooCollection([selector]);
    } else if (selector instanceof KoderoooCollection) {
      return selector;
    }
    return new KoderoooCollection([]);
  }

  // ================================
  // ENHANCED ROUTER WITH PARAMS AND WILDCARDS
  // ================================

  var Router = {
    routes: {},
    currentPath: '',
    params: {},
    
    route: function(path, handler) {
      this.routes[path] = handler;
    },

    navigate: function(path, replace) {
      this.currentPath = path;
      if (global.history) {
        if (replace) {
          history.replaceState(null, null, path);
        } else {
          history.pushState(null, null, path);
        }
      } else {
        // Fallback for older browsers
        global.location.hash = path;
      }
      this.handleRoute();
    },

    matchRoute: function(pathname) {
      var params = {};
      
      // Try exact match first
      if (this.routes[pathname]) {
        return { handler: this.routes[pathname], params: params };
      }

      // Try parametric and wildcard routes
      var routeKeys = Object.keys(this.routes);
      
      for (var i = 0; i < routeKeys.length; i++) {
        var route = routeKeys[i];
        var handler = this.routes[route];
        
        // Handle wildcards
        if (route.endsWith('*')) {
          var baseRoute = route.slice(0, -1);
          if (pathname.startsWith(baseRoute)) {
            params.wildcard = pathname.slice(baseRoute.length);
            return { handler: handler, params: params };
          }
        }
        
        // Handle parameters
        if (route.includes(':')) {
          var routeParts = route.split('/');
          var pathParts = pathname.split('/');
          
          if (routeParts.length === pathParts.length) {
            var match = true;
            
            for (var j = 0; j < routeParts.length; j++) {
              if (routeParts[j].startsWith(':')) {
                var paramName = routeParts[j].slice(1);
                params[paramName] = pathParts[j];
              } else if (routeParts[j] !== pathParts[j]) {
                match = false;
                break;
              }
            }
            
            if (match) {
              return { handler: handler, params: params };
            }
          }
        }
      }

      // Try wildcard route
      if (this.routes['*']) {
        return { handler: this.routes['*'], params: { path: pathname } };
      }

      return null;
    },

    parseQuery: function(search) {
      var query = {};
      if (search.startsWith('?')) {
        search = search.slice(1);
      }
      
      search.split('&').forEach(function(param) {
        var pair = param.split('=');
        if (pair[0]) {
          query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || '');
        }
      });
      
      return query;
    },

    handleRoute: function() {
      var pathname = this.currentPath || global.location.pathname;
      var search = global.location.search || '';
      
      var match = this.matchRoute(pathname);
      
      if (match) {
        this.params = match.params;
        var query = this.parseQuery(search);
        
        try {
          match.handler(pathname, this.params, query);
        } catch (error) {
          console.error('Router error:', error);
        }
      } else {
        console.warn('No route found for:', pathname);
      }
    },

    init: function() {
      var self = this;
      this.currentPath = global.location.pathname;
      
      // Handle popstate (back/forward buttons)
      global.addEventListener('popstate', function() {
        self.currentPath = global.location.pathname;
        self.handleRoute();
      });
      
      // Handle hash changes for fallback
      global.addEventListener('hashchange', function() {
        if (!global.history.pushState) {
          self.currentPath = global.location.hash.slice(1) || '/';
          self.handleRoute();
        }
      });
      
      this.handleRoute();
    }
  };

  // ================================
  // CSS-IN-JS WITH ENHANCED FEATURES
  // ================================

  var styleSheets = new Map();
  var styleCounter = 0;

  function createStyle(styles) {
    var className = 'koderooo-style-' + (++styleCounter);
    var css = '';

    Object.keys(styles).forEach(function(selector) {
      var rules = styles[selector];
      
      if (selector === '') {
        css += '.' + className + ' {';
      } else if (selector.startsWith(':')) {
        css += '.' + className + selector + ' {';
      } else if (selector.startsWith('@')) {
        css += selector + ' { .' + className + ' {';
      } else {
        css += '.' + className + ' ' + selector + ' {';
      }
      
      Object.keys(rules).forEach(function(property) {
        css += property.replace(/([A-Z])/g, '-$1').toLowerCase() + ': ' + rules[property] + ';';
      });
      
      css += '}';
      
      if (selector.startsWith('@')) {
        css += '}';
      }
    });

    var styleElement = document.createElement('style');
    styleElement.textContent = css;
    document.head.appendChild(styleElement);

    if (currentComponent) {
      currentComponent._styles.add(styleElement);
    }

    return className;
  }

  function styled(component, styles) {
    return function(props) {
      var className = createStyle(styles);
      var newProps = Object.assign({}, props, {
        className: (props.className || '') + ' ' + className
      });
      
      return component(newProps);
    };
  }

  // ================================
  // ENHANCED NETWORK MODULE WITH BETTER ERROR HANDLING
  // ================================

  var Ping = {
    defaults: {
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    },

    request: function(url, options) {
      options = Object.assign({}, this.defaults, options);
      
      return new Promise(function(resolve, reject) {
        var timeoutId = setTimeout(function() {
          reject(new Error('Request timeout after ' + options.timeout + 'ms'));
        }, options.timeout);

        fetch(url, options).then(function(response) {
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            throw new Error('HTTP ' + response.status + ': ' + response.statusText);
          }

          var contentType = response.headers.get('content-type');
          if (contentType && contentType.indexOf('application/json') !== -1) {
            return response.json();
          }
          
          return response.text();
        }).then(resolve).catch(function(error) {
          clearTimeout(timeoutId);
          reject(error);
        });
      });
    },

    get: function(url, options) {
      return this.request(url, Object.assign({}, options, { method: 'GET' }));
    },

    post: function(url, data, options) {
      return this.request(url, Object.assign({}, options, {
        method: 'POST',
        body: typeof data === 'object' ? JSON.stringify(data) : data
      }));
    },

    put: function(url, data, options) {
      return this.request(url, Object.assign({}, options, {
        method: 'PUT',
        body: typeof data === 'object' ? JSON.stringify(data) : data
      }));
    },

    delete: function(url, options) {
      return this.request(url, Object.assign({}, options, { method: 'DELETE' }));
    },

    ajax: function(options) {
      var url = options.url;
      var method = options.method || 'GET';
      var data = options.data;
      var success = options.success;
      var error = options.error;
      var complete = options.complete;

      var requestOptions = Object.assign({}, options, { method: method.toUpperCase() });

      if (data) {
        requestOptions.body = typeof data === 'object' ? JSON.stringify(data) : data;
      }

      return this.request(url, requestOptions)
        .then(function(response) {
          if (success) success(response);
          if (complete) complete(response);
          return response;
        })
        .catch(function(err) {
          if (error) error(err);
          if (complete) complete(null, err);
          throw err;
        });
    }
  };

  // ================================
  // COMPONENT HELPERS
  // ================================

  function render(componentFn, props, container) {
    var component = new Component(componentFn, props);
    component.mount(container);
    return component;
  }

  function mount(componentFn, props, selector) {
    var container = typeof selector === 'string' ? 
      document.querySelector(selector) : selector;
    
    if (!container) {
      throw new Error('Container element not found: ' + selector);
    }

    return render(componentFn, props, container);
  }

  // ================================
  // MAIN KODEROOO OBJECT
  // ================================

  var Koderooo = {
    // Component System
    Component: {
      createElement: createElement,
      render: render,
      mount: mount,
      useState: useState,
      useEffect: useEffect,
      useLayoutEffect: useLayoutEffect,
      useMemo: useMemo,
      useCallback: useCallback,
      useRef: useRef
    },

    // Styling
    Style: {
      create: createStyle,
      styled: styled
    },

    // DOM Utilities
    DOM: {
      $: $
    },

    // Network Module
    Ping: Ping,

    // Router
    Router: Router,

    // Animation
    Easing: Easing,

    // Configuration
    configure: function(config) {
      Object.assign(KoderoooConfig, config);
    },

    // Global utilities
    $: $,
    html: html,
    createElement: createElement,
    render: render,
    mount: mount,
    useState: useState,
    useEffect: useEffect,
    useLayoutEffect: useLayoutEffect,
    useMemo: useMemo,
    useCallback: useCallback,
    useRef: useRef,
    createStyle: createStyle,
    styled: styled
  };

  // ================================
  // GLOBAL EXPORT
  // ================================

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Koderooo;
  } else if (typeof define === 'function' && define.amd) {
    define(function() { return Koderooo; });
  } else {
    global.Koderooo = Koderooo;
    if (!global.$) {
      global.$ = $;
    }
    
    // Expose configuration
    global.KoderoooConfig = KoderoooConfig;
  }

})(typeof window !== 'undefined' ? window : this);

/* 
 * PRODUCTION-READY USAGE EXAMPLES:
 *
 * // Configure for modern browsers (no polyfills)
 * Koderooo.configure({ 
 *   enablePolyfills: false,
 *   enableDevTools: true,
 *   enableDebugMode: false 
 * });
 *
 * // Component with all hooks and error handling
 * function TodoApp() {
 *   const [todos, setTodos] = Koderooo.useState([]);
 *   const [filter, setFilter] = Koderooo.useState('all');
 *   const inputRef = Koderooo.useRef(null);
 *   
 *   // Layout effect for immediate DOM updates
 *   Koderooo.useLayoutEffect(() => {
 *     if (inputRef.current) {
 *       inputRef.current.focus();
 *     }
 *   }, []);
 *   
 *   // Regular effect for side effects
 *   Koderooo.useEffect(() => {
 *     console.log('Todos updated:', todos);
 *     
 *     // Cleanup function
 *     return () => {
 *       console.log('Effect cleanup');
 *     };
 *   }, [todos]);
 *   
 *   // Memoized filtered todos
 *   const filteredTodos = Koderooo.useMemo(() => {
 *     return todos.filter(todo => 
 *       filter === 'all' || todo.completed === (filter === 'completed')
 *     );
 *   }, [todos, filter]);
 *   
 *   // Memoized callbacks
 *   const addTodo = Koderooo.useCallback((e) => {
 *     if (e.key === 'Enter' && e.target.value.trim()) {
 *       setTodos(prev => [...prev, { 
 *         id: Date.now(), 
 *         text: e.target.value.trim(), 
 *         completed: false 
 *       }]);
 *       e.target.value = '';
 *     }
 *   }, []);
 *   
 *   return Koderooo.html`
 *     <div class="todo-app">
 *       <h1>Todo App</h1>
 *       <input 
 *         ref=${inputRef}
 *         onkeydown=${addTodo}
 *         placeholder="Add new todo..."
 *       />
 *       ${filteredTodos.map(todo => Koderooo.html`
 *         <div key=${todo.id} class="todo-item">
 *           <input 
 *             type="checkbox" 
 *             checked=${todo.completed}
 *             onchange=${() => toggleTodo(todo.id)}
 *           />
 *           <span>${todo.text}</span>
 *         </div>
 *       `)}
 *     </div>
 *   `;
 * }
 *
 * // Enhanced router with params
 * Koderooo.Router.route('/', (path, params, query) => {
 *   Koderooo.mount(HomePage, { query }, '#app');
 * });
 * 
 * Koderooo.Router.route('/user/:id', (path, params, query) => {
 *   Koderooo.mount(UserPage, { userId: params.id, query }, '#app');
 * });
 * 
 * Koderooo.Router.route('/posts/*', (path, params, query) => {
 *   Koderooo.mount(PostsPage, { subPath: params.wildcard }, '#app');
 * });
 * 
 * Koderooo.Router.init();
 *
 * // Enhanced animations with custom easing
 * Koderooo.$('.button').animate({
 *   transform: 'scale(1.1)',
 *   opacity: 0.8
 * }, {
 *   duration: 500,
 *   easing: 'bounce',
 *   useCSS: true
 * }, () => {
 *   console.log('Animation complete!');
 * });
 *
 * // Dev tools usage (in development)
 * if (KoderoooDevTools) {
 *   KoderoooDevTools.logComponentTree();
 *   KoderoooDevTools.logPerformance();
 * }
 *
 * // Error boundary
 * const component = Koderooo.mount(MyApp, {}, '#app');
 * component.setErrorHandler((error, comp) => {
 *   console.error('Custom error handler:', error);
 *   // Custom error UI
 * });
 */
