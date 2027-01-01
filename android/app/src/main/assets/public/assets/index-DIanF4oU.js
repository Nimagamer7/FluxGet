// \0rolldown/runtime.js
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts).catch(() => {});
	}
})();
// node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [], timerQueue = [], taskIdCounter = 1, currentTask = null, currentPriorityLevel = 3, isPerformingWork = !1, isHostCallbackScheduled = !1, isHostTimeoutScheduled = !1, needsPaint = !1, localSetTimeout = "function" === typeof setTimeout ? setTimeout : null, localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null, localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1, taskTimeoutID = -1, frameInterval = 5, startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 0x3fffffff;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));
// node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));
// node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"), REACT_MEMO_TYPE = Symbol.for("react.memo"), REACT_LAZY_TYPE = Symbol.for("react.lazy"), REACT_ACTIVITY_TYPE = Symbol.for("react.activity"), REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, assign = Object.assign, emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	}, hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));
// node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));
// node_modules/react-dom/cjs/react-dom.production.js
/**
* @license React
* react-dom.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var React = require_react();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function noop() {}
	var Internals = {
		d: {
			f: noop,
			r: function() {
				throw Error(formatProdErrorMessage(522));
			},
			D: noop,
			C: noop,
			L: noop,
			m: noop,
			X: noop,
			S: noop,
			M: noop
		},
		p: 0,
		findDOMNode: null
	}, REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable"), REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");
	function createPortal$1(children, containerInfo, implementation) {
		var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
		return {
			$$typeof: REACT_PORTAL_TYPE,
			key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
			children,
			containerInfo,
			implementation
		};
	}
	var ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function getCrossOriginStringAs(as, input) {
		if ("font" === as) return "";
		if ("string" === typeof input) return "use-credentials" === input ? input : "";
	}
	exports.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = Internals;
	exports.browser = function(reason) {
		return {
			$$typeof: REACT_RECOVERABLE_TYPE,
			_reason: reason
		};
	};
	exports.createPortal = function(children, container) {
		var key = 2 < arguments.length && void 0 !== arguments[2] ? arguments[2] : null;
		if (!container || 1 !== container.nodeType && 9 !== container.nodeType && 11 !== container.nodeType) throw Error(formatProdErrorMessage(299));
		return createPortal$1(children, container, null, key);
	};
	exports.flushSync = function(fn) {
		var previousTransition = ReactSharedInternals.T, previousUpdatePriority = Internals.p;
		try {
			if (ReactSharedInternals.T = null, Internals.p = 2, fn) return fn();
		} finally {
			ReactSharedInternals.T = previousTransition, Internals.p = previousUpdatePriority, Internals.d.f();
		}
	};
	exports.preconnect = function(href, options) {
		"string" === typeof href && (options ? (options = options.crossOrigin, options = "string" === typeof options ? "use-credentials" === options ? options : "" : void 0) : options = null, Internals.d.C(href, options));
	};
	exports.prefetchDNS = function(href) {
		"string" === typeof href && Internals.d.D(href);
	};
	exports.preinit = function(href, options) {
		if ("string" === typeof href && options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin), integrity = "string" === typeof options.integrity ? options.integrity : void 0, fetchPriority = "string" === typeof options.fetchPriority ? options.fetchPriority : void 0;
			"style" === as ? Internals.d.S(href, "string" === typeof options.precedence ? options.precedence : void 0, {
				crossOrigin,
				integrity,
				fetchPriority
			}) : "script" === as && Internals.d.X(href, {
				crossOrigin,
				integrity,
				fetchPriority,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0
			});
		}
	};
	exports.preinitModule = function(href, options) {
		if ("string" === typeof href) if ("object" === typeof options && null !== options) {
			if (null == options.as || "script" === options.as) {
				var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
				Internals.d.M(href, {
					crossOrigin,
					integrity: "string" === typeof options.integrity ? options.integrity : void 0,
					nonce: "string" === typeof options.nonce ? options.nonce : void 0,
					fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
				});
			}
		} else options ?? Internals.d.M(href);
	};
	exports.preload = function(href, options) {
		if ("string" === typeof href && "object" === typeof options && null !== options && "string" === typeof options.as) {
			var as = options.as, crossOrigin = getCrossOriginStringAs(as, options.crossOrigin);
			Internals.d.L(href, as, {
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				type: "string" === typeof options.type ? options.type : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0,
				referrerPolicy: "string" === typeof options.referrerPolicy ? options.referrerPolicy : void 0,
				imageSrcSet: "string" === typeof options.imageSrcSet ? options.imageSrcSet : void 0,
				imageSizes: "string" === typeof options.imageSizes ? options.imageSizes : void 0,
				media: "string" === typeof options.media ? options.media : void 0
			});
		}
	};
	exports.preloadModule = function(href, options) {
		if ("string" === typeof href) if (options) {
			var crossOrigin = getCrossOriginStringAs(options.as, options.crossOrigin);
			Internals.d.m(href, {
				as: "string" === typeof options.as && "script" !== options.as ? options.as : void 0,
				crossOrigin,
				integrity: "string" === typeof options.integrity ? options.integrity : void 0,
				nonce: "string" === typeof options.nonce ? options.nonce : void 0,
				fetchPriority: "string" === typeof options.fetchPriority ? options.fetchPriority : void 0
			});
		} else Internals.d.m(href);
	};
	exports.requestFormReset = function(form) {
		Internals.d.r(form);
	};
	exports.unstable_batchedUpdates = function(fn, a) {
		return fn(a);
	};
	exports.useFormState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useFormState(action, initialState, permalink);
	};
	exports.useFormStatus = function() {
		return ReactSharedInternals.H.useHostTransitionStatus();
	};
	exports.version = "19.3.1";
}));
// node_modules/react-dom/index.js
var require_react_dom = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_production();
}));
// node_modules/react-dom/cjs/react-dom-client.production.js
/**
* @license React
* react-dom-client.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_dom_client_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var Scheduler = require_scheduler(), React = require_react(), ReactDOM = require_react_dom();
	function formatProdErrorMessage(code) {
		var url = "https://react.dev/errors/" + code;
		if (1 < arguments.length) {
			url += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
		}
		return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function isValidContainer(node) {
		return !(!node || 1 !== node.nodeType && 9 !== node.nodeType && 11 !== node.nodeType);
	}
	function getNearestMountedFiber(fiber) {
		for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
		for (; node.return;) node = node.return;
		return 3 === node.tag ? fiber : null;
	}
	function getSuspenseInstanceFromFiber(fiber) {
		if (13 === fiber.tag) {
			var suspenseState = fiber.memoizedState;
			null === suspenseState && (fiber = fiber.alternate, null !== fiber && (suspenseState = fiber.memoizedState));
			if (null !== suspenseState) return suspenseState.dehydrated;
		}
		return null;
	}
	function getActivityInstanceFromFiber(fiber) {
		if (31 === fiber.tag) {
			var activityState = fiber.memoizedState;
			null === activityState && (fiber = fiber.alternate, null !== fiber && (activityState = fiber.memoizedState));
			if (null !== activityState) return activityState.dehydrated;
		}
		return null;
	}
	function assertIsMounted(fiber) {
		if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
	}
	function findCurrentFiberUsingSlowPath(fiber) {
		var alternate = fiber.alternate;
		if (!alternate) {
			alternate = getNearestMountedFiber(fiber);
			if (null === alternate) throw Error(formatProdErrorMessage(188));
			return alternate !== fiber ? null : fiber;
		}
		for (var a = fiber, b = alternate;;) {
			var parentA = a.return;
			if (null === parentA) break;
			var parentB = parentA.alternate;
			if (null === parentB) {
				b = parentA.return;
				if (null !== b) {
					a = b;
					continue;
				}
				break;
			}
			if (parentA.child === parentB.child) {
				for (parentB = parentA.child; parentB;) {
					if (parentB === a) return assertIsMounted(parentA), fiber;
					if (parentB === b) return assertIsMounted(parentA), alternate;
					parentB = parentB.sibling;
				}
				throw Error(formatProdErrorMessage(188));
			}
			if (a.return !== b.return) a = parentA, b = parentB;
			else {
				for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
					if (child$0 === a) {
						didFindChild = !0;
						a = parentA;
						b = parentB;
						break;
					}
					if (child$0 === b) {
						didFindChild = !0;
						b = parentA;
						a = parentB;
						break;
					}
					child$0 = child$0.sibling;
				}
				if (!didFindChild) {
					for (child$0 = parentB.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentB;
							b = parentA;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentB;
							a = parentA;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) throw Error(formatProdErrorMessage(189));
				}
			}
			if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
		}
		if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
		return a.stateNode.current === a ? fiber : alternate;
	}
	function findCurrentHostFiberImpl(node) {
		var tag = node.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
		for (node = node.child; null !== node;) {
			tag = findCurrentHostFiberImpl(node);
			if (null !== tag) return tag;
			node = node.sibling;
		}
		return null;
	}
	function traverseVisibleInstancesAndTextInstances(child, searchWithinHosts, fn, a, b, c) {
		for (; null !== child;) {
			if ((5 === child.tag || 27 === child.tag || 6 === child.tag) && fn(child, a, b, c) || (22 !== child.tag || null === child.memoizedState) && (searchWithinHosts || 5 !== child.tag && 27 !== child.tag) && traverseVisibleInstancesAndTextInstances(child.child, searchWithinHosts, fn, a, b, c)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getFragmentParentInstanceOrContainerFiber(fiber) {
		for (fiber = fiber.return; null !== fiber;) {
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) return fiber;
			fiber = fiber.return;
		}
		return null;
	}
	function fiberIsPortaledIntoHost(fiber) {
		var foundPortalParent = !1;
		for (fiber = fiber.return; null !== fiber;) {
			4 === fiber.tag && (foundPortalParent = !0);
			if (3 === fiber.tag || 5 === fiber.tag || 27 === fiber.tag) break;
			fiber = fiber.return;
		}
		return foundPortalParent;
	}
	function getFragmentInstanceOrTextInstanceSiblings(fiber) {
		var result = [null, null], parentHostFiber = getFragmentParentInstanceOrContainerFiber(fiber);
		if (null === parentHostFiber) return result;
		findFragmentInstanceOrTextInstanceSiblings(result, fiber, parentHostFiber.child, { foundSelf: !1 });
		return result;
	}
	function findFragmentInstanceOrTextInstanceSiblings(result, self, child, state) {
		for (; null !== child;) {
			if (child === self) state.foundSelf = !0;
			else if (5 === child.tag || 27 === child.tag || 6 === child.tag) {
				if (state.foundSelf) return result[1] = child, !0;
				result[0] = child;
			} else if ((22 !== child.tag || null === child.memoizedState) && findFragmentInstanceOrTextInstanceSiblings(result, self, child.child, state)) return !0;
			child = child.sibling;
		}
		return !1;
	}
	function getInstanceFromHostFiber(fiber) {
		switch (fiber.tag) {
			case 5:
			case 27:
			case 6: return fiber.stateNode;
			case 3: return fiber.stateNode.containerInfo;
			default: throw Error(formatProdErrorMessage(559));
		}
	}
	var searchTarget = null, searchBoundary = null;
	function isFiberPrecedingCheck(child, target, boundary) {
		return child === boundary ? !0 : child === target ? (searchTarget = child, !0) : !1;
	}
	function isFiberFollowingCheck(child, target, boundary) {
		return child === boundary ? (searchBoundary = child, !1) : child === target ? (null !== searchBoundary && (searchTarget = child), !0) : !1;
	}
	function getParentForFragmentAncestors(inst) {
		if (null === inst) return null;
		do
			inst = null === inst ? null : inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag && 3 !== inst.tag);
		return inst ? inst : null;
	}
	function getLowestCommonAncestor(instA, instB, getParent) {
		for (var depthA = 0, tempA = instA; tempA; tempA = getParent(tempA)) depthA++;
		tempA = 0;
		for (var tempB = instB; tempB; tempB = getParent(tempB)) tempA++;
		for (; 0 < depthA - tempA;) instA = getParent(instA), depthA--;
		for (; 0 < tempA - depthA;) instB = getParent(instB), tempA--;
		for (; depthA--;) {
			if (instA === instB || null !== instB && instA === instB.alternate) return instA;
			instA = getParent(instA);
			instB = getParent(instB);
		}
		return null;
	}
	var assign = Object.assign, REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element"), REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = Symbol.for("react.memo"), REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity"), REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
	var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel"), REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition"), REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
	function getComponentNameFromType(type) {
		if (null == type) return null;
		if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
		if ("string" === typeof type) return type;
		switch (type) {
			case REACT_FRAGMENT_TYPE: return "Fragment";
			case REACT_PROFILER_TYPE: return "Profiler";
			case REACT_STRICT_MODE_TYPE: return "StrictMode";
			case REACT_SUSPENSE_TYPE: return "Suspense";
			case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
			case REACT_ACTIVITY_TYPE: return "Activity";
			case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
		}
		if ("object" === typeof type) switch (type.$$typeof) {
			case REACT_PORTAL_TYPE: return "Portal";
			case REACT_CONTEXT_TYPE: return type.displayName || "Context";
			case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
			case REACT_FORWARD_REF_TYPE:
				var innerType = type.render;
				type = type.displayName;
				type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
				return type;
			case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
			case REACT_LAZY_TYPE:
				innerType = type._payload;
				type = type._init;
				try {
					return getComponentNameFromType(type(innerType));
				} catch (x) {}
		}
		return null;
	}
	var isArrayImpl = Array.isArray, ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ReactDOMSharedInternals = ReactDOM.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, sharedNotPendingObject = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, valueStack = [], index = -1;
	function createCursor(defaultValue) {
		return { current: defaultValue };
	}
	function pop(cursor) {
		0 > index || (cursor.current = valueStack[index], valueStack[index] = null, index--);
	}
	function push(cursor, value) {
		index++;
		valueStack[index] = cursor.current;
		cursor.current = value;
	}
	var contextStackCursor = createCursor(null), contextFiberStackCursor = createCursor(null), rootInstanceStackCursor = createCursor(null), hostTransitionProviderCursor = createCursor(null);
	function pushHostContainer(fiber, nextRootInstance) {
		push(rootInstanceStackCursor, nextRootInstance);
		push(contextFiberStackCursor, fiber);
		push(contextStackCursor, null);
		switch (nextRootInstance.nodeType) {
			case 9:
			case 11:
				fiber = (fiber = nextRootInstance.documentElement) ? (fiber = fiber.namespaceURI) ? getOwnHostContext(fiber) : 0 : 0;
				break;
			default: if (fiber = nextRootInstance.tagName, nextRootInstance = nextRootInstance.namespaceURI) nextRootInstance = getOwnHostContext(nextRootInstance), fiber = getChildHostContextProd(nextRootInstance, fiber);
			else switch (fiber) {
				case "svg":
					fiber = 1;
					break;
				case "math":
					fiber = 2;
					break;
				default: fiber = 0;
			}
		}
		pop(contextStackCursor);
		push(contextStackCursor, fiber);
	}
	function popHostContainer() {
		pop(contextStackCursor);
		pop(contextFiberStackCursor);
		pop(rootInstanceStackCursor);
	}
	function pushHostContext(fiber) {
		var stateHook = fiber.memoizedState;
		null !== stateHook && (HostTransitionContext._currentValue = stateHook.memoizedState, push(hostTransitionProviderCursor, fiber));
		stateHook = contextStackCursor.current;
		var JSCompiler_inline_result = getChildHostContextProd(stateHook, fiber.type);
		stateHook !== JSCompiler_inline_result && (push(contextFiberStackCursor, fiber), push(contextStackCursor, JSCompiler_inline_result));
	}
	function popHostContext(fiber) {
		contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
		hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), HostTransitionContext._currentValue = sharedNotPendingObject);
	}
	var prefix, suffix;
	function describeBuiltInComponentFrame(name) {
		if (void 0 === prefix) try {
			throw Error();
		} catch (x) {
			var match = x.stack.trim().match(/\n( *(at )?)/);
			prefix = match && match[1] || "";
			suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + prefix + name + suffix;
	}
	var reentry = !1;
	function describeNativeComponentFrame(fn, construct) {
		if (!fn || reentry) return "";
		reentry = !0;
		var previousPrepareStackTrace = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var RunInRootFrame = { DetermineComponentFrameRoot: function() {
				try {
					if (construct) {
						var Fake = function() {
							throw Error();
						};
						Object.defineProperty(Fake.prototype, "props", { set: function() {
							throw Error();
						} });
						if ("object" === typeof Reflect && Reflect.construct) {
							try {
								Reflect.construct(Fake, []);
							} catch (x) {
								var control = x;
							}
							Reflect.construct(fn, [], Fake);
						} else {
							try {
								Fake.call();
							} catch (x$1) {
								control = x$1;
							}
							Fake = !1;
							try {
								var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
								Object.defineProperty(fn.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								});
								Fake = !0;
								new fn();
							} finally {
								Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
							}
						}
					} else {
						try {
							throw Error();
						} catch (x$2) {
							control = x$2;
						}
						(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
					}
				} catch (sample) {
					if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
				}
				return [null, null];
			} };
			RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
			namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
			if (sampleStack && controlStack) {
				var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
				for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
				for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
				if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
				for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
					if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
						if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
							var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
							fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
							return frame;
						}
					while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
					break;
				}
			}
		} finally {
			reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
		}
		return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
	}
	function describeFiber(fiber, childFiber) {
		switch (fiber.tag) {
			case 26:
			case 27:
			case 5: return describeBuiltInComponentFrame(fiber.type);
			case 16: return describeBuiltInComponentFrame("Lazy");
			case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
			case 19: return describeBuiltInComponentFrame("SuspenseList");
			case 0:
			case 15: return describeNativeComponentFrame(fiber.type, !1);
			case 11: return describeNativeComponentFrame(fiber.type.render, !1);
			case 1: return describeNativeComponentFrame(fiber.type, !0);
			case 31: return describeBuiltInComponentFrame("Activity");
			case 30: return describeBuiltInComponentFrame("ViewTransition");
			default: return "";
		}
	}
	function getStackByFiberInDevAndProd(workInProgress) {
		try {
			var info = "", previous = null;
			do
				info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
			while (workInProgress);
			return info;
		} catch (x) {
			return "\nError generating stack: " + x.message + "\n" + x.stack;
		}
	}
	var hasOwnProperty = Object.prototype.hasOwnProperty, scheduleCallback$3 = Scheduler.unstable_scheduleCallback, cancelCallback$1 = Scheduler.unstable_cancelCallback, shouldYield = Scheduler.unstable_shouldYield, requestPaint = Scheduler.unstable_requestPaint, now = Scheduler.unstable_now, getCurrentPriorityLevel = Scheduler.unstable_getCurrentPriorityLevel, ImmediatePriority = Scheduler.unstable_ImmediatePriority, UserBlockingPriority = Scheduler.unstable_UserBlockingPriority, NormalPriority$1 = Scheduler.unstable_NormalPriority, LowPriority = Scheduler.unstable_LowPriority, IdlePriority = Scheduler.unstable_IdlePriority, log$1 = Scheduler.log, unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue, rendererID = null, injectedHook = null;
	function setIsStrictModeForDevtools(newIsStrictMode) {
		"function" === typeof log$1 && unstable_setDisableYieldValue(newIsStrictMode);
		if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
			injectedHook.setStrictMode(rendererID, newIsStrictMode);
		} catch (err) {}
	}
	var clz32 = Math.clz32 ? Math.clz32 : clz32Fallback, log = Math.log, LN2 = Math.LN2;
	function clz32Fallback(x) {
		x >>>= 0;
		return 0 === x ? 32 : 31 - (log(x) / LN2 | 0) | 0;
	}
	var nextTransitionUpdateLane = 256, nextTransitionDeferredLane = 262144, nextRetryLane = 4194304;
	function getHighestPriorityLanes(lanes) {
		var pendingSyncLanes = lanes & 42;
		if (0 !== pendingSyncLanes) return pendingSyncLanes;
		switch (lanes & -lanes) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return lanes & -lanes;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return lanes & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return lanes & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return lanes;
		}
	}
	function getNextLanes(root, wipLanes, rootHasPendingCommit) {
		var pendingLanes = root.pendingLanes;
		if (0 === pendingLanes) return 0;
		var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
		root = root.warmLanes;
		var nonIdlePendingLanes = pendingLanes & 0x7ffffff;
		0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
		return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
	}
	function checkIfRootIsPrerendering(root, renderLanes) {
		return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
	}
	function getEntangledLanes(root, renderLanes) {
		0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
		var allEntangledLanes = root.entangledLanes;
		if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
			var index$4 = 31 - clz32(allEntangledLanes), lane = 1 << index$4;
			renderLanes |= root[index$4];
			allEntangledLanes &= ~lane;
		}
		return renderLanes;
	}
	function computeExpirationTime(lane, currentTime) {
		switch (lane) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return currentTime + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return currentTime + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 0x8000000:
			case 268435456:
			case 536870912:
			case 0x40000000: return -1;
			default: return -1;
		}
	}
	function claimNextRetryLane() {
		var lane = nextRetryLane;
		nextRetryLane <<= 1;
		0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
		return lane;
	}
	function createLaneMap(initial) {
		for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
		return laneMap;
	}
	function markRootUpdated$1(root, updateLane) {
		root.pendingLanes |= updateLane;
		268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
	}
	function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
		var previouslyPendingLanes = root.pendingLanes;
		root.pendingLanes = remainingLanes;
		root.suspendedLanes = 0;
		root.pingedLanes = 0;
		root.warmLanes = 0;
		root.expiredLanes &= remainingLanes;
		root.entangledLanes &= remainingLanes;
		root.errorRecoveryDisabledLanes &= remainingLanes;
		root.shellSuspendCounter = 0;
		var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
		for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
			var index$7 = 31 - clz32(remainingLanes), lane = 1 << index$7;
			entanglements[index$7] = 0;
			expirationTimes[index$7] = -1;
			var hiddenUpdatesForLane = hiddenUpdates[index$7];
			if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$7] = null, index$7 = 0; index$7 < hiddenUpdatesForLane.length; index$7++) {
				var update = hiddenUpdatesForLane[index$7];
				null !== update && (update.lane &= -536870913);
			}
			remainingLanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
		0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
	}
	function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
		root.pendingLanes |= spawnedLane;
		root.suspendedLanes &= ~spawnedLane;
		var spawnedLaneIndex = 31 - clz32(spawnedLane);
		root.entangledLanes |= spawnedLane;
		root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 0x40000000 | entangledLanes & 261930;
	}
	function markRootEntangled(root, entangledLanes) {
		var rootEntangledLanes = root.entangledLanes |= entangledLanes;
		for (root = root.entanglements; rootEntangledLanes;) {
			var index$8 = 31 - clz32(rootEntangledLanes), lane = 1 << index$8;
			lane & entangledLanes | root[index$8] & entangledLanes && (root[index$8] |= entangledLanes);
			rootEntangledLanes &= ~lane;
		}
	}
	function getBumpedLaneForHydration(root, renderLanes) {
		var renderLane = renderLanes & -renderLanes;
		renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
		return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
	}
	function getBumpedLaneForHydrationByLane(lane) {
		switch (lane) {
			case 2:
				lane = 1;
				break;
			case 8:
				lane = 4;
				break;
			case 32:
				lane = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				lane = 128;
				break;
			case 268435456:
				lane = 0x8000000;
				break;
			default: lane = 0;
		}
		return lane;
	}
	function lanesToEventPriority(lanes) {
		lanes &= -lanes;
		return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 0x7ffffff) ? 32 : 268435456 : 8 : 2;
	}
	function resolveUpdatePriority() {
		var updatePriority = ReactDOMSharedInternals.p;
		if (0 !== updatePriority) return updatePriority;
		updatePriority = window.event;
		return void 0 === updatePriority ? 32 : getEventPriority(updatePriority.type);
	}
	function runWithPriority(priority, fn) {
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			return ReactDOMSharedInternals.p = priority, fn();
		} finally {
			ReactDOMSharedInternals.p = previousPriority;
		}
	}
	var randomKey = Math.random().toString(36).slice(2), internalInstanceKey = "__reactFiber$" + randomKey, internalPropsKey = "__reactProps$" + randomKey, internalContainerInstanceKey = "__reactContainer$" + randomKey, internalEventHandlersKey = "__reactEvents$" + randomKey, internalEventHandlerListenersKey = "__reactListeners$" + randomKey, internalEventHandlesSetKey = "__reactHandles$" + randomKey, internalRootNodeResourcesKey = "__reactResources$" + randomKey, internalHoistableMarker = "__reactMarker$" + randomKey, internalLoadPendingKey = "__reactLoad$" + randomKey;
	function detachDeletedInstance(node) {
		delete node[internalInstanceKey];
		delete node[internalPropsKey];
		delete node[internalEventHandlerListenersKey];
		delete node[internalEventHandlesSetKey];
	}
	function getClosestInstanceFromNode(targetNode) {
		var targetInst;
		if (targetInst = targetNode[internalInstanceKey]) return targetInst;
		for (var parentNode = targetNode.parentNode; parentNode;) {
			if (targetInst = parentNode[internalContainerInstanceKey] || parentNode[internalInstanceKey]) {
				parentNode = targetInst.alternate;
				if (null !== targetInst.child || null !== parentNode && null !== parentNode.child) for (targetNode = getParentHydrationBoundary(targetNode); null !== targetNode;) {
					if (parentNode = targetNode[internalInstanceKey]) return parentNode;
					targetNode = getParentHydrationBoundary(targetNode);
				}
				return targetInst;
			}
			targetNode = parentNode;
			parentNode = targetNode.parentNode;
		}
		return null;
	}
	function getInstanceFromNode(node) {
		if (node = node[internalInstanceKey] || node[internalContainerInstanceKey]) {
			var tag = node.tag;
			if (5 === tag || 6 === tag || 13 === tag || 31 === tag || 26 === tag || 27 === tag || 3 === tag) return node;
		}
		return null;
	}
	function getNodeFromInstance(inst) {
		var tag = inst.tag;
		if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return inst.stateNode;
		throw Error(formatProdErrorMessage(33));
	}
	function getResourcesFromRoot(root) {
		var resources = root[internalRootNodeResourcesKey];
		resources || (resources = root[internalRootNodeResourcesKey] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		});
		return resources;
	}
	function markNodeAsHoistable(node) {
		node[internalHoistableMarker] = !0;
	}
	function clearPendingLoadOnNode(node) {
		node[internalLoadPendingKey] = void 0;
	}
	var allNativeEvents = /* @__PURE__ */ new Set(), registrationNameDependencies = {};
	function registerTwoPhaseEvent(registrationName, dependencies) {
		registerDirectEvent(registrationName, dependencies);
		registerDirectEvent(registrationName + "Capture", dependencies);
	}
	function registerDirectEvent(registrationName, dependencies) {
		registrationNameDependencies[registrationName] = dependencies;
		for (registrationName = 0; registrationName < dependencies.length; registrationName++) allNativeEvents.add(dependencies[registrationName]);
	}
	var VALID_ATTRIBUTE_NAME_REGEX = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), illegalAttributeNameCache = {}, validatedAttributeNameCache = {};
	function isAttributeNameSafe(attributeName) {
		if (hasOwnProperty.call(validatedAttributeNameCache, attributeName)) return !0;
		if (hasOwnProperty.call(illegalAttributeNameCache, attributeName)) return !1;
		if (VALID_ATTRIBUTE_NAME_REGEX.test(attributeName)) return validatedAttributeNameCache[attributeName] = !0;
		illegalAttributeNameCache[attributeName] = !0;
		return !1;
	}
	var viewTransitionMutationContext = !1;
	function pushMutationContext() {
		var prev = viewTransitionMutationContext;
		viewTransitionMutationContext = !1;
		return prev;
	}
	function setValueForAttribute(node, name, value) {
		if (isAttributeNameSafe(name)) if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
					node.removeAttribute(name);
					return;
				case "boolean":
					var prefix$10 = name.toLowerCase().slice(0, 5);
					if ("data-" !== prefix$10 && "aria-" !== prefix$10) {
						node.removeAttribute(name);
						return;
					}
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForKnownAttribute(node, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttribute(name, value);
		}
	}
	function setValueForNamespacedAttribute(node, namespace, name, value) {
		if (null === value) node.removeAttribute(name);
		else {
			switch (typeof value) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					node.removeAttribute(name);
					return;
			}
			node.setAttributeNS(namespace, name, value);
		}
	}
	function getToStringValue(value) {
		switch (typeof value) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return value;
			case "object": return value;
			default: return "";
		}
	}
	function isCheckable(elem) {
		var type = elem.type;
		return (elem = elem.nodeName) && "input" === elem.toLowerCase() && ("checkbox" === type || "radio" === type);
	}
	function trackValueOnNode(node, valueField, currentValue) {
		var descriptor = Object.getOwnPropertyDescriptor(node.constructor.prototype, valueField);
		if (!node.hasOwnProperty(valueField) && "undefined" !== typeof descriptor && "function" === typeof descriptor.get && "function" === typeof descriptor.set) {
			var get = descriptor.get, set = descriptor.set;
			Object.defineProperty(node, valueField, {
				configurable: !0,
				get: function() {
					return get.call(this);
				},
				set: function(value) {
					currentValue = "" + value;
					set.call(this, value);
				}
			});
			Object.defineProperty(node, valueField, { enumerable: descriptor.enumerable });
			return {
				getValue: function() {
					return currentValue;
				},
				setValue: function(value) {
					currentValue = "" + value;
				},
				stopTracking: function() {
					node._valueTracker = null;
					delete node[valueField];
				}
			};
		}
	}
	function track(node) {
		if (!node._valueTracker) {
			var valueField = isCheckable(node) ? "checked" : "value";
			node._valueTracker = trackValueOnNode(node, valueField, "" + node[valueField]);
		}
	}
	function updateValueIfChanged(node) {
		if (!node) return !1;
		var tracker = node._valueTracker;
		if (!tracker) return !0;
		var lastValue = tracker.getValue();
		var value = "";
		node && (value = isCheckable(node) ? node.checked ? "true" : "false" : node.value);
		node = value;
		return node !== lastValue ? (tracker.setValue(node), !0) : !1;
	}
	var escapeSelectorAttributeValueInsideDoubleQuotesRegex = /[\n"\\]/g;
	function escapeSelectorAttributeValueInsideDoubleQuotes(value) {
		return value.replace(escapeSelectorAttributeValueInsideDoubleQuotesRegex, function(ch) {
			return "\\" + ch.charCodeAt(0).toString(16) + " ";
		});
	}
	function updateInput(element, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name) {
		element.name = "";
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type ? element.type = type : element.removeAttribute("type");
		if (null != value) if ("number" === type) {
			if (0 === value && "" === element.value || element.value != value) element.value = "" + getToStringValue(value);
		} else element.value !== "" + getToStringValue(value) && (element.value = "" + getToStringValue(value));
		else "submit" !== type && "reset" !== type || element.removeAttribute("value");
		null != value ? "number" === type && element.value == value ? setDefaultValue(element, getToStringValue(element.value)) : setDefaultValue(element, getToStringValue(value)) : null != defaultValue ? setDefaultValue(element, getToStringValue(defaultValue)) : null != lastDefaultValue && element.removeAttribute("value");
		null == checked && null != defaultChecked && (element.defaultChecked = !!defaultChecked);
		null != checked && (element.checked = checked && "function" !== typeof checked && "symbol" !== typeof checked);
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name ? element.name = "" + getToStringValue(name) : element.removeAttribute("name");
	}
	function initInput(element, value, defaultValue, checked, defaultChecked, type, name, isHydrating) {
		null != type && "function" !== typeof type && "symbol" !== typeof type && "boolean" !== typeof type && (element.type = type);
		if (null != value || null != defaultValue) {
			if (!("submit" !== type && "reset" !== type || void 0 !== value && null !== value)) {
				track(element);
				return;
			}
			defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
			value = null != value ? "" + getToStringValue(value) : defaultValue;
			isHydrating || value === element.value || (element.value = value);
			element.defaultValue = value;
		}
		checked = null != checked ? checked : defaultChecked;
		checked = "function" !== typeof checked && "symbol" !== typeof checked && !!checked;
		element.checked = isHydrating ? element.checked : !!checked;
		element.defaultChecked = !!checked;
		null != name && "function" !== typeof name && "symbol" !== typeof name && "boolean" !== typeof name && (element.name = name);
		track(element);
	}
	function setDefaultValue(node, value) {
		node.defaultValue !== "" + value && (node.defaultValue = "" + value);
	}
	function updateOptions(node, multiple, propValue, setDefaultSelected) {
		node = node.options;
		if (multiple) {
			multiple = {};
			for (var i = 0; i < propValue.length; i++) multiple["$" + propValue[i]] = !0;
			for (propValue = 0; propValue < node.length; propValue++) i = multiple.hasOwnProperty("$" + node[propValue].value), node[propValue].selected !== i && (node[propValue].selected = i), i && setDefaultSelected && (node[propValue].defaultSelected = !0);
		} else {
			propValue = "" + getToStringValue(propValue);
			multiple = null;
			for (i = 0; i < node.length; i++) {
				if (node[i].value === propValue) {
					node[i].selected = !0;
					setDefaultSelected && (node[i].defaultSelected = !0);
					return;
				}
				null !== multiple || node[i].disabled || (multiple = node[i]);
			}
			null !== multiple && (multiple.selected = !0);
		}
	}
	function updateTextarea(element, value, defaultValue) {
		if (null != value && (value = "" + getToStringValue(value), value !== element.value && (element.value = value), null == defaultValue)) {
			element.defaultValue !== value && (element.defaultValue = value);
			return;
		}
		element.defaultValue = null != defaultValue ? "" + getToStringValue(defaultValue) : "";
	}
	function initTextarea(element, value, defaultValue, children) {
		if (null == value) {
			if (null != children) {
				if (null != defaultValue) throw Error(formatProdErrorMessage(92));
				if (isArrayImpl(children)) {
					if (1 < children.length) throw Error(formatProdErrorMessage(93));
					children = children[0];
				}
				defaultValue = children;
			}
			defaultValue ??= "";
			value = defaultValue;
		}
		defaultValue = getToStringValue(value);
		element.defaultValue = defaultValue;
		children = element.textContent;
		children === defaultValue && "" !== children && null !== children && (element.value = children);
		track(element);
	}
	function setTextContent(node, text) {
		if (text) {
			var firstChild = node.firstChild;
			if (firstChild && firstChild === node.lastChild && 3 === firstChild.nodeType) {
				firstChild.nodeValue = text;
				return;
			}
		}
		node.textContent = text;
	}
	var unitlessNumbers = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function setValueForStyle(style, styleName, value) {
		var isCustomProperty = 0 === styleName.indexOf("--");
		null == value || "boolean" === typeof value || "" === value ? isCustomProperty ? style.setProperty(styleName, "") : "float" === styleName ? style.cssFloat = "" : style[styleName] = "" : isCustomProperty ? style.setProperty(styleName, value) : "number" !== typeof value || 0 === value || unitlessNumbers.has(styleName) ? "float" === styleName ? style.cssFloat = value : style[styleName] = ("" + value).trim() : style[styleName] = value + "px";
	}
	function setValueForStyles(node, styles, prevStyles) {
		if (null != styles && "object" !== typeof styles) throw Error(formatProdErrorMessage(62));
		node = node.style;
		if (null != prevStyles) {
			for (var styleName in prevStyles) !prevStyles.hasOwnProperty(styleName) || null != styles && styles.hasOwnProperty(styleName) || (0 === styleName.indexOf("--") ? node.setProperty(styleName, "") : "float" === styleName ? node.cssFloat = "" : node[styleName] = "", viewTransitionMutationContext = !0);
			for (var styleName$16 in styles) styleName = styles[styleName$16], styles.hasOwnProperty(styleName$16) && prevStyles[styleName$16] !== styleName && (setValueForStyle(node, styleName$16, styleName), viewTransitionMutationContext = !0);
		} else for (var styleName$17 in styles) styles.hasOwnProperty(styleName$17) && setValueForStyle(node, styleName$17, styles[styleName$17]);
	}
	function isCustomElement(tagName) {
		if (-1 === tagName.indexOf("-")) return !1;
		switch (tagName) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var aliases = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), isJavaScriptProtocol = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function sanitizeURL(url) {
		return isJavaScriptProtocol.test("" + url) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : url;
	}
	function noop$1() {}
	var currentReplayingEvent = null;
	function getEventTarget(nativeEvent) {
		nativeEvent = nativeEvent.target || nativeEvent.srcElement || window;
		nativeEvent.correspondingUseElement && (nativeEvent = nativeEvent.correspondingUseElement);
		return 3 === nativeEvent.nodeType ? nativeEvent.parentNode : nativeEvent;
	}
	var restoreTarget = null, restoreQueue = null;
	function restoreStateOfTarget(target) {
		var internalInstance = getInstanceFromNode(target);
		if (internalInstance && (target = internalInstance.stateNode)) {
			var props = target[internalPropsKey] || null;
			a: switch (target = internalInstance.stateNode, internalInstance.type) {
				case "input":
					updateInput(target, props.value, props.defaultValue, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name);
					internalInstance = props.name;
					if ("radio" === props.type && null != internalInstance) {
						for (props = target; props.parentNode;) props = props.parentNode;
						props = props.querySelectorAll("input[name=\"" + escapeSelectorAttributeValueInsideDoubleQuotes("" + internalInstance) + "\"][type=\"radio\"]");
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) {
							var otherNode = props[internalInstance];
							if (otherNode !== target && otherNode.form === target.form) {
								var otherProps = otherNode[internalPropsKey] || null;
								if (!otherProps) throw Error(formatProdErrorMessage(90));
								updateInput(otherNode, otherProps.value, otherProps.defaultValue, otherProps.defaultValue, otherProps.checked, otherProps.defaultChecked, otherProps.type, otherProps.name);
							}
						}
						for (internalInstance = 0; internalInstance < props.length; internalInstance++) otherNode = props[internalInstance], otherNode.form === target.form && updateValueIfChanged(otherNode);
					}
					break a;
				case "textarea":
					updateTextarea(target, props.value, props.defaultValue);
					break a;
				case "select": internalInstance = props.value, null != internalInstance && updateOptions(target, !!props.multiple, internalInstance, !1);
			}
		}
	}
	var isInsideEventHandler = !1;
	function batchedUpdates$1(fn, a, b) {
		if (isInsideEventHandler) return fn(a, b);
		isInsideEventHandler = !0;
		try {
			return fn(a);
		} finally {
			if (isInsideEventHandler = !1, null !== restoreTarget || null !== restoreQueue) {
				if (flushSyncWork$1(), restoreTarget && (a = restoreTarget, fn = restoreQueue, restoreQueue = restoreTarget = null, restoreStateOfTarget(a), fn)) for (a = 0; a < fn.length; a++) restoreStateOfTarget(fn[a]);
			}
		}
	}
	function getListener(inst, registrationName) {
		var stateNode = inst.stateNode;
		if (null === stateNode) return null;
		var props = stateNode[internalPropsKey] || null;
		if (null === props) return null;
		stateNode = props[registrationName];
		a: switch (registrationName) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(props = !props.disabled) || (inst = inst.type, props = !("button" === inst || "input" === inst || "select" === inst || "textarea" === inst));
				inst = !props;
				break a;
			default: inst = !1;
		}
		if (inst) return null;
		if (stateNode && "function" !== typeof stateNode) throw Error(formatProdErrorMessage(231, registrationName, typeof stateNode));
		return stateNode;
	}
	var canUseDOM = !("undefined" === typeof window || "undefined" === typeof window.document || "undefined" === typeof window.document.createElement), passiveBrowserEventsSupported = !1;
	if (canUseDOM) try {
		var options = {};
		Object.defineProperty(options, "passive", { get: function() {
			passiveBrowserEventsSupported = !0;
		} });
		window.addEventListener("test", options, options);
		window.removeEventListener("test", options, options);
	} catch (e) {
		passiveBrowserEventsSupported = !1;
	}
	var root = null, startText = null, fallbackText = null;
	function getData() {
		if (fallbackText) return fallbackText;
		var start, startValue = startText, startLength = startValue.length, end, endValue = "value" in root ? root.value : root.textContent, endLength = endValue.length;
		for (start = 0; start < startLength && startValue[start] === endValue[start]; start++);
		var minEnd = startLength - start;
		for (end = 1; end <= minEnd && startValue[startLength - end] === endValue[endLength - end]; end++);
		return fallbackText = endValue.slice(start, 1 < end ? 1 - end : void 0);
	}
	function getEventCharCode(nativeEvent) {
		var keyCode = nativeEvent.keyCode;
		"charCode" in nativeEvent ? (nativeEvent = nativeEvent.charCode, 0 === nativeEvent && 13 === keyCode && (nativeEvent = 13)) : nativeEvent = keyCode;
		10 === nativeEvent && (nativeEvent = 13);
		return 32 <= nativeEvent || 13 === nativeEvent ? nativeEvent : 0;
	}
	function functionThatReturnsTrue() {
		return !0;
	}
	function functionThatReturnsFalse() {
		return !1;
	}
	function createSyntheticEvent(Interface) {
		function SyntheticBaseEvent(reactName, reactEventType, targetInst, nativeEvent, nativeEventTarget) {
			this._reactName = reactName;
			this._targetInst = targetInst;
			this.type = reactEventType;
			this.nativeEvent = nativeEvent;
			this.target = nativeEventTarget;
			this.currentTarget = null;
			for (var propName in Interface) Interface.hasOwnProperty(propName) && (reactName = Interface[propName], this[propName] = reactName ? reactName(nativeEvent) : nativeEvent[propName]);
			this.isDefaultPrevented = (null != nativeEvent.defaultPrevented ? nativeEvent.defaultPrevented : !1 === nativeEvent.returnValue) ? functionThatReturnsTrue : functionThatReturnsFalse;
			this.isPropagationStopped = functionThatReturnsFalse;
			return this;
		}
		assign(SyntheticBaseEvent.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var event = this.nativeEvent;
				event && (event.preventDefault ? event.preventDefault() : "unknown" !== typeof event.returnValue && (event.returnValue = !1), this.isDefaultPrevented = functionThatReturnsTrue);
			},
			stopPropagation: function() {
				var event = this.nativeEvent;
				event && (event.stopPropagation ? event.stopPropagation() : "unknown" !== typeof event.cancelBubble && (event.cancelBubble = !0), this.isPropagationStopped = functionThatReturnsTrue);
			},
			persist: function() {},
			isPersistent: functionThatReturnsTrue
		});
		return SyntheticBaseEvent;
	}
	var EventInterface = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(event) {
			return event.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, SyntheticEvent = createSyntheticEvent(EventInterface), UIEventInterface = assign({}, EventInterface, {
		view: 0,
		detail: 0
	}), SyntheticUIEvent = createSyntheticEvent(UIEventInterface), lastMovementX, lastMovementY, lastMouseEvent, MouseEventInterface = assign({}, UIEventInterface, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: getEventModifierState,
		button: 0,
		buttons: 0,
		relatedTarget: function(event) {
			return void 0 === event.relatedTarget ? event.fromElement === event.srcElement ? event.toElement : event.fromElement : event.relatedTarget;
		},
		movementX: function(event) {
			if ("movementX" in event) return event.movementX;
			event !== lastMouseEvent && (lastMouseEvent && "mousemove" === event.type ? (lastMovementX = event.screenX - lastMouseEvent.screenX, lastMovementY = event.screenY - lastMouseEvent.screenY) : lastMovementY = lastMovementX = 0, lastMouseEvent = event);
			return lastMovementX;
		},
		movementY: function(event) {
			return "movementY" in event ? event.movementY : lastMovementY;
		}
	}), SyntheticMouseEvent = createSyntheticEvent(MouseEventInterface), SyntheticDragEvent = createSyntheticEvent(assign({}, MouseEventInterface, { dataTransfer: 0 })), SyntheticFocusEvent = createSyntheticEvent(assign({}, UIEventInterface, { relatedTarget: 0 })), SyntheticAnimationEvent = createSyntheticEvent(assign({}, EventInterface, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), SyntheticClipboardEvent = createSyntheticEvent(assign({}, EventInterface, { clipboardData: function(event) {
		return "clipboardData" in event ? event.clipboardData : window.clipboardData;
	} })), SyntheticCompositionEvent = createSyntheticEvent(assign({}, EventInterface, { data: 0 })), normalizeKey = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, translateToKey = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, modifierKeyToProp = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function modifierStateGetter(keyArg) {
		var nativeEvent = this.nativeEvent;
		return nativeEvent.getModifierState ? nativeEvent.getModifierState(keyArg) : (keyArg = modifierKeyToProp[keyArg]) ? !!nativeEvent[keyArg] : !1;
	}
	function getEventModifierState() {
		return modifierStateGetter;
	}
	var SyntheticKeyboardEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		key: function(nativeEvent) {
			if (nativeEvent.key) {
				var key = normalizeKey[nativeEvent.key] || nativeEvent.key;
				if ("Unidentified" !== key) return key;
			}
			return "keypress" === nativeEvent.type ? (nativeEvent = getEventCharCode(nativeEvent), 13 === nativeEvent ? "Enter" : String.fromCharCode(nativeEvent)) : "keydown" === nativeEvent.type || "keyup" === nativeEvent.type ? translateToKey[nativeEvent.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: getEventModifierState,
		charCode: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : 0;
		},
		keyCode: function(event) {
			return "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		},
		which: function(event) {
			return "keypress" === event.type ? getEventCharCode(event) : "keydown" === event.type || "keyup" === event.type ? event.keyCode : 0;
		}
	})), SyntheticPointerEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), SyntheticSubmitEvent = createSyntheticEvent(assign({}, EventInterface, { submitter: 0 })), SyntheticTouchEvent = createSyntheticEvent(assign({}, UIEventInterface, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: getEventModifierState
	})), SyntheticTransitionEvent = createSyntheticEvent(assign({}, EventInterface, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), SyntheticWheelEvent = createSyntheticEvent(assign({}, MouseEventInterface, {
		deltaX: function(event) {
			return "deltaX" in event ? event.deltaX : "wheelDeltaX" in event ? -event.wheelDeltaX : 0;
		},
		deltaY: function(event) {
			return "deltaY" in event ? event.deltaY : "wheelDeltaY" in event ? -event.wheelDeltaY : "wheelDelta" in event ? -event.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), SyntheticToggleEvent = createSyntheticEvent(assign({}, EventInterface, {
		newState: 0,
		oldState: 0,
		source: 0
	})), END_KEYCODES = [
		9,
		13,
		27,
		32
	], canUseCompositionEvent = canUseDOM && "CompositionEvent" in window, documentMode = null;
	canUseDOM && "documentMode" in document && (documentMode = document.documentMode);
	var canUseTextInputEvent = canUseDOM && "TextEvent" in window && !documentMode, useFallbackCompositionData = canUseDOM && (!canUseCompositionEvent || documentMode && 8 < documentMode && 11 >= documentMode), SPACEBAR_CHAR = String.fromCharCode(32), hasSpaceKeypress = !1;
	function isFallbackCompositionEnd(domEventName, nativeEvent) {
		switch (domEventName) {
			case "keyup": return -1 !== END_KEYCODES.indexOf(nativeEvent.keyCode);
			case "keydown": return 229 !== nativeEvent.keyCode;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function getDataFromCustomEvent(nativeEvent) {
		nativeEvent = nativeEvent.detail;
		return "object" === typeof nativeEvent && "data" in nativeEvent ? nativeEvent.data : null;
	}
	var isComposing = !1;
	function getNativeBeforeInputChars(domEventName, nativeEvent) {
		switch (domEventName) {
			case "compositionend": return getDataFromCustomEvent(nativeEvent);
			case "keypress":
				if (32 !== nativeEvent.which) return null;
				hasSpaceKeypress = !0;
				return SPACEBAR_CHAR;
			case "textInput": return domEventName = nativeEvent.data, domEventName === SPACEBAR_CHAR && hasSpaceKeypress ? null : domEventName;
			default: return null;
		}
	}
	function getFallbackBeforeInputChars(domEventName, nativeEvent) {
		if (isComposing) return "compositionend" === domEventName || !canUseCompositionEvent && isFallbackCompositionEnd(domEventName, nativeEvent) ? (domEventName = getData(), fallbackText = startText = root = null, isComposing = !1, domEventName) : null;
		switch (domEventName) {
			case "paste": return null;
			case "keypress":
				if (!(nativeEvent.ctrlKey || nativeEvent.altKey || nativeEvent.metaKey) || nativeEvent.ctrlKey && nativeEvent.altKey) {
					if (nativeEvent.char && 1 < nativeEvent.char.length) return nativeEvent.char;
					if (nativeEvent.which) return String.fromCharCode(nativeEvent.which);
				}
				return null;
			case "compositionend": return useFallbackCompositionData && "ko" !== nativeEvent.locale ? null : nativeEvent.data;
			default: return null;
		}
	}
	var supportedInputTypes = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function isTextInputElement(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return "input" === nodeName ? !!supportedInputTypes[elem.type] : "textarea" === nodeName ? !0 : !1;
	}
	function createAndAccumulateChangeEvent(dispatchQueue, inst, nativeEvent, target) {
		restoreTarget ? restoreQueue ? restoreQueue.push(target) : restoreQueue = [target] : restoreTarget = target;
		inst = accumulateTwoPhaseListeners(inst, "onChange");
		0 < inst.length && (nativeEvent = new SyntheticEvent("onChange", "change", null, nativeEvent, target), dispatchQueue.push({
			event: nativeEvent,
			listeners: inst
		}));
	}
	var activeElement$1 = null, activeElementInst$1 = null;
	function runEventInBatch(dispatchQueue) {
		processDispatchQueue(dispatchQueue, 0);
	}
	function getInstIfValueChanged(targetInst) {
		if (updateValueIfChanged(getNodeFromInstance(targetInst))) return targetInst;
	}
	function getTargetInstForChangeEvent(domEventName, targetInst) {
		if ("change" === domEventName) return targetInst;
	}
	var isInputEventSupported = !1;
	if (canUseDOM) {
		var JSCompiler_inline_result$jscomp$318;
		if (canUseDOM) {
			var isSupported$jscomp$inline_474 = "oninput" in document;
			if (!isSupported$jscomp$inline_474) {
				var element$jscomp$inline_475 = document.createElement("div");
				element$jscomp$inline_475.setAttribute("oninput", "return;");
				isSupported$jscomp$inline_474 = "function" === typeof element$jscomp$inline_475.oninput;
			}
			JSCompiler_inline_result$jscomp$318 = isSupported$jscomp$inline_474;
		} else JSCompiler_inline_result$jscomp$318 = !1;
		isInputEventSupported = JSCompiler_inline_result$jscomp$318 && (!document.documentMode || 9 < document.documentMode);
	}
	function stopWatchingForValueChange() {
		activeElement$1 && (activeElement$1.detachEvent("onpropertychange", handlePropertyChange), activeElementInst$1 = activeElement$1 = null);
	}
	function handlePropertyChange(nativeEvent) {
		if ("value" === nativeEvent.propertyName && getInstIfValueChanged(activeElementInst$1)) {
			var dispatchQueue = [];
			createAndAccumulateChangeEvent(dispatchQueue, activeElementInst$1, nativeEvent, getEventTarget(nativeEvent));
			batchedUpdates$1(runEventInBatch, dispatchQueue);
		}
	}
	function handleEventsForInputEventPolyfill(domEventName, target, targetInst) {
		"focusin" === domEventName ? (stopWatchingForValueChange(), activeElement$1 = target, activeElementInst$1 = targetInst, activeElement$1.attachEvent("onpropertychange", handlePropertyChange)) : "focusout" === domEventName && stopWatchingForValueChange();
	}
	function getTargetInstForInputEventPolyfill(domEventName) {
		if ("selectionchange" === domEventName || "keyup" === domEventName || "keydown" === domEventName) return getInstIfValueChanged(activeElementInst$1);
	}
	function getTargetInstForClickEvent(domEventName, targetInst) {
		if ("click" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function getTargetInstForInputOrChangeEvent(domEventName, targetInst) {
		if ("input" === domEventName || "change" === domEventName) return getInstIfValueChanged(targetInst);
	}
	function is(x, y) {
		return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
	}
	var objectIs = "function" === typeof Object.is ? Object.is : is;
	function shallowEqual(objA, objB) {
		if (objectIs(objA, objB)) return !0;
		if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
		var keysA = Object.keys(objA), keysB = Object.keys(objB);
		if (keysA.length !== keysB.length) return !1;
		for (keysB = 0; keysB < keysA.length; keysB++) {
			var currentKey = keysA[keysB];
			if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
		}
		return !0;
	}
	function getActiveElement(doc) {
		doc = doc || ("undefined" !== typeof document ? document : void 0);
		if ("undefined" === typeof doc) return null;
		try {
			return doc.activeElement || doc.body;
		} catch (e$20) {
			return doc.body;
		}
	}
	function getLeafNode(node) {
		for (; node && node.firstChild;) node = node.firstChild;
		return node;
	}
	function getNodeForCharacterOffset(root, offset) {
		var node = getLeafNode(root);
		root = 0;
		for (var nodeEnd; node;) {
			if (3 === node.nodeType) {
				nodeEnd = root + node.textContent.length;
				if (root <= offset && nodeEnd >= offset) return {
					node,
					offset: offset - root
				};
				root = nodeEnd;
			}
			a: {
				for (; node;) {
					if (node.nextSibling) {
						node = node.nextSibling;
						break a;
					}
					node = node.parentNode;
				}
				node = void 0;
			}
			node = getLeafNode(node);
		}
	}
	function containsNode(outerNode, innerNode) {
		return outerNode && innerNode ? outerNode === innerNode ? !0 : outerNode && 3 === outerNode.nodeType ? !1 : innerNode && 3 === innerNode.nodeType ? containsNode(outerNode, innerNode.parentNode) : "contains" in outerNode ? outerNode.contains(innerNode) : outerNode.compareDocumentPosition ? !!(outerNode.compareDocumentPosition(innerNode) & 16) : !1 : !1;
	}
	function getActiveElementDeep(containerInfo) {
		containerInfo = null != containerInfo && null != containerInfo.ownerDocument && null != containerInfo.ownerDocument.defaultView ? containerInfo.ownerDocument.defaultView : window;
		for (var element = getActiveElement(containerInfo.document); element instanceof containerInfo.HTMLIFrameElement;) {
			try {
				var JSCompiler_inline_result = "string" === typeof element.contentWindow.location.href;
			} catch (err) {
				JSCompiler_inline_result = !1;
			}
			if (JSCompiler_inline_result) containerInfo = element.contentWindow;
			else break;
			element = getActiveElement(containerInfo.document);
		}
		return element;
	}
	function hasSelectionCapabilities(elem) {
		var nodeName = elem && elem.nodeName && elem.nodeName.toLowerCase();
		return nodeName && ("input" === nodeName && ("text" === elem.type || "search" === elem.type || "tel" === elem.type || "url" === elem.type || "password" === elem.type) || "textarea" === nodeName || "true" === elem.contentEditable);
	}
	var skipSelectionChangeEvent = canUseDOM && "documentMode" in document && 11 >= document.documentMode, activeElement = null, activeElementInst = null, lastSelection = null, mouseDown = !1;
	function constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget) {
		var doc = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget.document : 9 === nativeEventTarget.nodeType ? nativeEventTarget : nativeEventTarget.ownerDocument;
		mouseDown || null == activeElement || activeElement !== getActiveElement(doc) || (doc = activeElement, "selectionStart" in doc && hasSelectionCapabilities(doc) ? doc = {
			start: doc.selectionStart,
			end: doc.selectionEnd
		} : (doc = (doc.ownerDocument && doc.ownerDocument.defaultView || window).getSelection(), doc = {
			anchorNode: doc.anchorNode,
			anchorOffset: doc.anchorOffset,
			focusNode: doc.focusNode,
			focusOffset: doc.focusOffset
		}), lastSelection && shallowEqual(lastSelection, doc) || (lastSelection = doc, doc = accumulateTwoPhaseListeners(activeElementInst, "onSelect"), 0 < doc.length && (nativeEvent = new SyntheticEvent("onSelect", "select", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
			event: nativeEvent,
			listeners: doc
		}), nativeEvent.target = activeElement)));
	}
	function makePrefixMap(styleProp, eventName) {
		var prefixes = {};
		prefixes[styleProp.toLowerCase()] = eventName.toLowerCase();
		prefixes["Webkit" + styleProp] = "webkit" + eventName;
		prefixes["Moz" + styleProp] = "moz" + eventName;
		return prefixes;
	}
	var vendorPrefixes = {
		animationend: makePrefixMap("Animation", "AnimationEnd"),
		animationiteration: makePrefixMap("Animation", "AnimationIteration"),
		animationstart: makePrefixMap("Animation", "AnimationStart"),
		transitionrun: makePrefixMap("Transition", "TransitionRun"),
		transitionstart: makePrefixMap("Transition", "TransitionStart"),
		transitioncancel: makePrefixMap("Transition", "TransitionCancel"),
		transitionend: makePrefixMap("Transition", "TransitionEnd")
	}, prefixedEventNames = {}, style = {};
	canUseDOM && (style = document.createElement("div").style, "AnimationEvent" in window || (delete vendorPrefixes.animationend.animation, delete vendorPrefixes.animationiteration.animation, delete vendorPrefixes.animationstart.animation), "TransitionEvent" in window || delete vendorPrefixes.transitionend.transition);
	function getVendorPrefixedEventName(eventName) {
		if (prefixedEventNames[eventName]) return prefixedEventNames[eventName];
		if (!vendorPrefixes[eventName]) return eventName;
		var prefixMap = vendorPrefixes[eventName], styleProp;
		for (styleProp in prefixMap) if (prefixMap.hasOwnProperty(styleProp) && styleProp in style) return prefixedEventNames[eventName] = prefixMap[styleProp];
		return eventName;
	}
	var ANIMATION_END = getVendorPrefixedEventName("animationend"), ANIMATION_ITERATION = getVendorPrefixedEventName("animationiteration"), ANIMATION_START = getVendorPrefixedEventName("animationstart"), TRANSITION_RUN = getVendorPrefixedEventName("transitionrun"), TRANSITION_START = getVendorPrefixedEventName("transitionstart"), TRANSITION_CANCEL = getVendorPrefixedEventName("transitioncancel"), TRANSITION_END = getVendorPrefixedEventName("transitionend"), topLevelEventsToReactNames = /* @__PURE__ */ new Map(), simpleEventPluginEvents = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	simpleEventPluginEvents.push("scrollEnd");
	function registerSimpleEvent(domEventName, reactName) {
		topLevelEventsToReactNames.set(domEventName, reactName);
		registerTwoPhaseEvent(reactName, [domEventName]);
	}
	var globalClientIdCounter$1 = 0;
	function getViewTransitionName(props, instance) {
		if (null != props.name && "auto" !== props.name) return props.name;
		if (null !== instance.autoName) return instance.autoName;
		props = pendingEffectsRoot.identifierPrefix;
		var globalClientId = globalClientIdCounter$1++;
		props = "_" + props + "t_" + globalClientId.toString(32) + "_";
		return instance.autoName = props;
	}
	function getClassNameByType(classByType) {
		if (null == classByType || "string" === typeof classByType) return classByType;
		var className = null, activeTypes = pendingTransitionTypes;
		if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
			var match = classByType[activeTypes[i]];
			if (null != match) {
				if ("none" === match) return "none";
				className = null == className ? match : className + (" " + match);
			}
		}
		return null == className ? classByType.default : className;
	}
	function getViewTransitionClassName(defaultClass, eventClass) {
		defaultClass = getClassNameByType(defaultClass);
		eventClass = getClassNameByType(eventClass);
		return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	}, concurrentQueues = [], concurrentQueuesIndex = 0, concurrentlyUpdatedLanes = 0;
	function finishQueueingConcurrentUpdates() {
		for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
			var fiber = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var queue = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var update = concurrentQueues[i];
			concurrentQueues[i++] = null;
			var lane = concurrentQueues[i];
			concurrentQueues[i++] = null;
			if (null !== queue && null !== update) {
				var pending = queue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				queue.pending = update;
			}
			0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
		}
	}
	function enqueueUpdate$1(fiber, queue, update, lane) {
		concurrentQueues[concurrentQueuesIndex++] = fiber;
		concurrentQueues[concurrentQueuesIndex++] = queue;
		concurrentQueues[concurrentQueuesIndex++] = update;
		concurrentQueues[concurrentQueuesIndex++] = lane;
		concurrentlyUpdatedLanes |= lane;
		fiber.lanes |= lane;
		fiber = fiber.alternate;
		null !== fiber && (fiber.lanes |= lane);
	}
	function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
		enqueueUpdate$1(fiber, queue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function enqueueConcurrentRenderForLane(fiber, lane) {
		enqueueUpdate$1(fiber, null, null, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
		sourceFiber.lanes |= lane;
		var alternate = sourceFiber.alternate;
		null !== alternate && (alternate.lanes |= lane);
		for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
		return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
	}
	function getRootForUpdatedFiber(sourceFiber) {
		if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
		for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
		return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
	}
	var emptyContextObject = {};
	function FiberNode(tag, pendingProps, key, mode) {
		this.tag = tag;
		this.key = key;
		this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
		this.index = 0;
		this.refCleanup = this.ref = null;
		this.pendingProps = pendingProps;
		this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
		this.mode = mode;
		this.subtreeFlags = this.flags = 0;
		this.deletions = null;
		this.childLanes = this.lanes = 0;
		this.alternate = null;
	}
	function createFiberImplClass(tag, pendingProps, key, mode) {
		return new FiberNode(tag, pendingProps, key, mode);
	}
	function shouldConstruct(Component) {
		Component = Component.prototype;
		return !(!Component || !Component.isReactComponent);
	}
	function createWorkInProgress(current, pendingProps) {
		var workInProgress = current.alternate;
		null === workInProgress ? (workInProgress = createFiberImplClass(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
		workInProgress.flags = current.flags & 0x47f00000;
		workInProgress.childLanes = current.childLanes;
		workInProgress.lanes = current.lanes;
		workInProgress.child = current.child;
		workInProgress.memoizedProps = current.memoizedProps;
		workInProgress.memoizedState = current.memoizedState;
		workInProgress.updateQueue = current.updateQueue;
		pendingProps = current.dependencies;
		workInProgress.dependencies = null === pendingProps ? null : {
			lanes: pendingProps.lanes,
			firstContext: pendingProps.firstContext
		};
		workInProgress.sibling = current.sibling;
		workInProgress.index = current.index;
		workInProgress.ref = current.ref;
		workInProgress.refCleanup = current.refCleanup;
		return workInProgress;
	}
	function resetWorkInProgress(workInProgress, renderLanes) {
		workInProgress.flags &= 0x47f00002;
		var current = workInProgress.alternate;
		null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
			lanes: renderLanes.lanes,
			firstContext: renderLanes.firstContext
		});
		return workInProgress;
	}
	function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
		var fiberTag = 0;
		owner = type;
		if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
		else if ("string" === typeof owner) fiberTag = isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : "html" === type || "head" === type || "body" === type ? 27 : 5;
		else a: switch (owner) {
			case REACT_ACTIVITY_TYPE: return type = createFiberImplClass(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
			case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
			case REACT_STRICT_MODE_TYPE:
				fiberTag = 8;
				mode |= 24;
				break;
			case REACT_PROFILER_TYPE: return type = createFiberImplClass(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_TYPE: return type = createFiberImplClass(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
			case REACT_SUSPENSE_LIST_TYPE: return type = createFiberImplClass(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
			case REACT_LEGACY_HIDDEN_TYPE:
			case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiberImplClass(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, type;
			default:
				if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
					case REACT_CONTEXT_TYPE:
						fiberTag = 10;
						break a;
					case REACT_CONSUMER_TYPE:
						fiberTag = 9;
						break a;
					case REACT_FORWARD_REF_TYPE:
						fiberTag = 11;
						break a;
					case REACT_MEMO_TYPE:
						fiberTag = 14;
						break a;
					case REACT_LAZY_TYPE:
						fiberTag = 16;
						owner = null;
						break a;
				}
				fiberTag = 29;
				pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
				owner = null;
		}
		key = createFiberImplClass(fiberTag, pendingProps, key, mode);
		key.elementType = type;
		key.type = owner;
		key.lanes = lanes;
		return key;
	}
	function createFiberFromFragment(elements, mode, lanes, key) {
		elements = createFiberImplClass(7, elements, key, mode);
		elements.lanes = lanes;
		return elements;
	}
	function createFiberFromText(content, mode, lanes) {
		content = createFiberImplClass(6, content, null, mode);
		content.lanes = lanes;
		return content;
	}
	function createFiberFromDehydratedFragment(dehydratedNode) {
		var fiber = createFiberImplClass(18, null, null, 0);
		fiber.stateNode = dehydratedNode;
		return fiber;
	}
	function createFiberFromPortal(portal, mode, lanes) {
		mode = createFiberImplClass(4, null !== portal.children ? portal.children : [], portal.key, mode);
		mode.lanes = lanes;
		mode.stateNode = {
			containerInfo: portal.containerInfo,
			pendingChildren: null,
			implementation: portal.implementation
		};
		return mode;
	}
	var CapturedStacks = /* @__PURE__ */ new WeakMap();
	function createCapturedValueAtFiber(value, source) {
		if ("object" === typeof value && null !== value) {
			var existing = CapturedStacks.get(value);
			if (void 0 !== existing) return existing;
			source = {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
			CapturedStacks.set(value, source);
			return source;
		}
		return {
			value,
			source,
			stack: getStackByFiberInDevAndProd(source)
		};
	}
	var forkStack = [], forkStackIndex = 0, treeForkProvider = null, treeForkCount = 0, idStack = [], idStackIndex = 0, treeContextProvider = null, treeContextId = 1, treeContextOverflow = "";
	function pushTreeFork(workInProgress, totalChildren) {
		forkStack[forkStackIndex++] = treeForkCount;
		forkStack[forkStackIndex++] = treeForkProvider;
		treeForkProvider = workInProgress;
		treeForkCount = totalChildren;
	}
	function pushTreeId(workInProgress, totalChildren, index) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextProvider = workInProgress;
		var baseIdWithLeadingBit = treeContextId;
		workInProgress = treeContextOverflow;
		var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
		baseIdWithLeadingBit &= ~(1 << baseLength);
		index += 1;
		var length = 32 - clz32(totalChildren) + baseLength;
		if (30 < length) {
			var numberOfOverflowBits = baseLength - baseLength % 5;
			length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
			baseIdWithLeadingBit >>= numberOfOverflowBits;
			baseLength -= numberOfOverflowBits;
			treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
			treeContextOverflow = length + workInProgress;
		} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
	}
	function pushMaterializedTreeId(workInProgress) {
		null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
	}
	function popTreeContext(workInProgress) {
		for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
		for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
	}
	function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
		idStack[idStackIndex++] = treeContextId;
		idStack[idStackIndex++] = treeContextOverflow;
		idStack[idStackIndex++] = treeContextProvider;
		treeContextId = suspendedContext.id;
		treeContextOverflow = suspendedContext.overflow;
		treeContextProvider = workInProgress;
	}
	var hydrationParentFiber = null, nextHydratableInstance = null, isHydrating = !1, hydrationErrors = null, rootOrSingletonContext = !1, HydrationMismatchException = Error(formatProdErrorMessage(519));
	function throwOnHydrationMismatch(fiber) {
		queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
		throw HydrationMismatchException;
	}
	function prepareToHydrateHostInstance(fiber) {
		var instance = fiber.stateNode, type = fiber.type, props = fiber.memoizedProps;
		instance[internalInstanceKey] = fiber;
		instance[internalPropsKey] = props;
		switch (type) {
			case "dialog":
				listenToNonDelegatedEvent("cancel", instance);
				listenToNonDelegatedEvent("close", instance);
				break;
			case "iframe":
			case "object":
			case "embed":
				listenToNonDelegatedEvent("load", instance);
				break;
			case "video":
			case "audio":
				for (type = 0; type < mediaEventTypes.length; type++) listenToNonDelegatedEvent(mediaEventTypes[type], instance);
				break;
			case "source":
				listenToNonDelegatedEvent("error", instance);
				break;
			case "img":
			case "image":
			case "link":
				listenToNonDelegatedEvent("error", instance);
				listenToNonDelegatedEvent("load", instance);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", instance);
				break;
			case "input":
				listenToNonDelegatedEvent("invalid", instance);
				initInput(instance, props.value, props.defaultValue, props.checked, props.defaultChecked, props.type, props.name, !0);
				break;
			case "select":
				listenToNonDelegatedEvent("invalid", instance);
				break;
			case "textarea": listenToNonDelegatedEvent("invalid", instance), initTextarea(instance, props.value, props.defaultValue, props.children);
		}
		type = props.children;
		"string" !== typeof type && "number" !== typeof type && "bigint" !== typeof type || instance.textContent === "" + type || !0 === props.suppressHydrationWarning || checkForUnmatchedText(instance.textContent, type) ? (null != props.popover && (listenToNonDelegatedEvent("beforetoggle", instance), listenToNonDelegatedEvent("toggle", instance)), null != props.onScroll && listenToNonDelegatedEvent("scroll", instance), null != props.onScrollEnd && listenToNonDelegatedEvent("scrollend", instance), null != props.onClick && (instance.onclick = noop$1), instance = !0) : instance = !1;
		instance || throwOnHydrationMismatch(fiber, !0);
	}
	function popToNextHostParent(fiber) {
		for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
			case 5:
			case 31:
			case 13:
				rootOrSingletonContext = !1;
				return;
			case 27:
			case 3:
				rootOrSingletonContext = !0;
				return;
			default: hydrationParentFiber = hydrationParentFiber.return;
		}
	}
	function popHydrationState(fiber) {
		if (fiber !== hydrationParentFiber) return !1;
		if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
		var tag = fiber.tag, JSCompiler_temp;
		if (JSCompiler_temp = 3 !== tag && 27 !== tag) {
			if (JSCompiler_temp = 5 === tag) JSCompiler_temp = fiber.type, JSCompiler_temp = !("form" !== JSCompiler_temp && "button" !== JSCompiler_temp) || shouldSetTextContent(fiber.type, fiber.memoizedProps);
			JSCompiler_temp = !JSCompiler_temp;
		}
		JSCompiler_temp && nextHydratableInstance && throwOnHydrationMismatch(fiber);
		popToNextHostParent(fiber);
		if (13 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else if (31 === tag) {
			fiber = fiber.memoizedState;
			fiber = null !== fiber ? fiber.dehydrated : null;
			if (!fiber) throw Error(formatProdErrorMessage(317));
			nextHydratableInstance = getNextHydratableInstanceAfterHydrationBoundary(fiber);
		} else 27 === tag ? (tag = nextHydratableInstance, isSingletonScope(fiber.type) ? (fiber = previousHydratableOnEnteringScopedSingleton, previousHydratableOnEnteringScopedSingleton = null, nextHydratableInstance = fiber) : nextHydratableInstance = tag) : nextHydratableInstance = hydrationParentFiber ? getNextHydratable(fiber.stateNode.nextSibling) : null;
		return !0;
	}
	function resetHydrationState() {
		nextHydratableInstance = hydrationParentFiber = null;
		isHydrating = !1;
	}
	function upgradeHydrationErrorsToRecoverable() {
		var queuedErrors = hydrationErrors;
		null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
		return queuedErrors;
	}
	function queueHydrationError(error) {
		null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
	}
	var valueCursor = createCursor(null), currentlyRenderingFiber$1 = null, lastContextDependency = null;
	function pushProvider(providerFiber, context, nextValue) {
		push(valueCursor, context._currentValue);
		context._currentValue = nextValue;
	}
	function popProvider(context) {
		context._currentValue = valueCursor.current;
		pop(valueCursor);
	}
	function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
		for (; null !== parent;) {
			var alternate = parent.alternate;
			(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
			if (parent === propagationRoot) break;
			parent = parent.return;
		}
	}
	function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
		var fiber = workInProgress.child;
		null !== fiber && (fiber.return = workInProgress);
		for (; null !== fiber;) {
			var list = fiber.dependencies;
			if (null !== list) {
				var nextFiber = fiber.child;
				list = list.firstContext;
				a: for (; null !== list;) {
					var dependency = list;
					list = fiber;
					for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
						list.lanes |= renderLanes;
						dependency = list.alternate;
						null !== dependency && (dependency.lanes |= renderLanes);
						scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
						forcePropagateEntireTree || (nextFiber = null);
						break a;
					}
					list = dependency.next;
				}
			} else if (18 === fiber.tag) {
				nextFiber = fiber.return;
				if (null === nextFiber) throw Error(formatProdErrorMessage(341));
				nextFiber.lanes |= renderLanes;
				list = nextFiber.alternate;
				null !== list && (list.lanes |= renderLanes);
				scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
				nextFiber = null;
			} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
			if (null !== nextFiber) nextFiber.return = fiber;
			else for (nextFiber = fiber; null !== nextFiber;) {
				if (nextFiber === workInProgress) {
					nextFiber = null;
					break;
				}
				fiber = nextFiber.sibling;
				if (null !== fiber) {
					fiber.return = nextFiber.return;
					nextFiber = fiber;
					break;
				}
				nextFiber = nextFiber.return;
			}
			fiber = nextFiber;
		}
	}
	function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
		current = null;
		for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
			if (!isInsidePropagationBailout) {
				if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
				else if (0 !== (parent.flags & 262144)) break;
			}
			if (10 === parent.tag) {
				var currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent = currentParent.memoizedProps;
				if (null !== currentParent) {
					var context = parent.type;
					objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
				}
			} else if (parent === hostTransitionProviderCursor.current) {
				currentParent = parent.alternate;
				if (null === currentParent) throw Error(formatProdErrorMessage(387));
				currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
			}
			parent = parent.return;
		}
		null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
		workInProgress.flags |= 262144;
		return null !== current;
	}
	function checkIfContextChanged(currentDependencies) {
		for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
			if (!objectIs(currentDependencies.context._currentValue, currentDependencies.memoizedValue)) return !0;
			currentDependencies = currentDependencies.next;
		}
		return !1;
	}
	function prepareToReadContext(workInProgress) {
		currentlyRenderingFiber$1 = workInProgress;
		lastContextDependency = null;
		workInProgress = workInProgress.dependencies;
		null !== workInProgress && (workInProgress.firstContext = null);
	}
	function readContext(context) {
		return readContextForConsumer(currentlyRenderingFiber$1, context);
	}
	function readContextDuringReconciliation(consumer, context) {
		null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
		return readContextForConsumer(consumer, context);
	}
	function readContextForConsumer(consumer, context) {
		var value = context._currentValue;
		context = {
			context,
			memoizedValue: value,
			next: null
		};
		if (null === lastContextDependency) {
			if (null === consumer) throw Error(formatProdErrorMessage(308));
			lastContextDependency = context;
			consumer.dependencies = {
				lanes: 0,
				firstContext: context
			};
			consumer.flags |= 524288;
		} else lastContextDependency = lastContextDependency.next = context;
		return value;
	}
	var AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
		var listeners = [], signal = this.signal = {
			aborted: !1,
			addEventListener: function(type, listener) {
				listeners.push(listener);
			}
		};
		this.abort = function() {
			signal.aborted = !0;
			listeners.forEach(function(listener) {
				return listener();
			});
		};
	}, scheduleCallback$2 = Scheduler.unstable_scheduleCallback, NormalPriority = Scheduler.unstable_NormalPriority, CacheContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function createCache() {
		return {
			controller: new AbortControllerLocal(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function releaseCache(cache) {
		cache.refCount--;
		0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
			cache.controller.abort();
		});
	}
	function queueTransitionTypes(root, transitionTypes) {
		if (0 !== (root.pendingLanes & 4194048)) {
			var queued = root.transitionTypes;
			null === queued && (queued = root.transitionTypes = []);
			for (root = 0; root < transitionTypes.length; root++) {
				var transitionType = transitionTypes[root];
				-1 === queued.indexOf(transitionType) && queued.push(transitionType);
			}
		}
	}
	var entangledTransitionTypes = null;
	function claimQueuedTransitionTypes(root) {
		var claimed = root.transitionTypes;
		root.transitionTypes = null;
		return claimed;
	}
	var currentEntangledListeners = null, currentEntangledPendingCount = 0, currentEntangledLane = 0, currentEntangledActionThenable = null;
	function entangleAsyncAction(transition, thenable) {
		if (null === currentEntangledListeners) {
			var entangledListeners = currentEntangledListeners = [];
			currentEntangledPendingCount = 0;
			currentEntangledLane = requestTransitionLane();
			currentEntangledActionThenable = {
				status: "pending",
				value: void 0,
				then: function(resolve) {
					entangledListeners.push(resolve);
				}
			};
		}
		currentEntangledPendingCount++;
		thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
		return thenable;
	}
	function pingEngtangledActionScope() {
		if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
			null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
			var listeners = currentEntangledListeners;
			currentEntangledListeners = null;
			currentEntangledLane = 0;
			currentEntangledActionThenable = null;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
		}
	}
	function chainThenableValue(thenable, result) {
		var listeners = [], thenableWithOverride = {
			status: "pending",
			value: null,
			reason: null,
			then: function(resolve) {
				listeners.push(resolve);
			}
		};
		thenable.then(function() {
			thenableWithOverride.status = "fulfilled";
			thenableWithOverride.value = result;
			for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
		}, function(error) {
			thenableWithOverride.status = "rejected";
			thenableWithOverride.reason = error;
			for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
		});
		return thenableWithOverride;
	}
	var prevOnStartTransitionFinish = ReactSharedInternals.S;
	ReactSharedInternals.S = function(transition, returnValue) {
		globalMostRecentTransitionTime = now();
		"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
		if (null !== entangledTransitionTypes) for (var root$28 = firstScheduledRoot; null !== root$28;) queueTransitionTypes(root$28, entangledTransitionTypes), root$28 = root$28.next;
		root$28 = transition.types;
		if (null !== root$28) {
			for (var root$29 = firstScheduledRoot; null !== root$29;) queueTransitionTypes(root$29, root$28), root$29 = root$29.next;
			if (0 !== currentEntangledLane) {
				root$29 = entangledTransitionTypes;
				null === root$29 && (root$29 = entangledTransitionTypes = []);
				for (var i = 0; i < root$28.length; i++) {
					var transitionType = root$28[i];
					-1 === root$29.indexOf(transitionType) && root$29.push(transitionType);
				}
			}
		}
		null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
	};
	var resumedCache = createCursor(null);
	function peekCacheFromPool() {
		var cacheResumedFromPreviousRender = resumedCache.current;
		return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
	}
	function pushTransition(offscreenWorkInProgress, prevCachePool) {
		null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
	}
	function getSuspendedCache() {
		var cacheFromPool = peekCacheFromPool();
		return null === cacheFromPool ? null : {
			parent: CacheContext._currentValue,
			pool: cacheFromPool
		};
	}
	var SuspenseException = Error(formatProdErrorMessage(460)), SuspenseyCommitException = Error(formatProdErrorMessage(474)), SuspenseActionException = Error(formatProdErrorMessage(542)), noopSuspenseyCommitThenable = { then: function() {} };
	function isThenableResolved(thenable) {
		thenable = thenable.status;
		return "fulfilled" === thenable || "rejected" === thenable;
	}
	function trackUsedThenable(thenableState, thenable, index) {
		index = thenableState[index];
		void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected":
				thenableState = thenable.reason;
				checkIfUseWrappedInAsyncCatch(thenableState);
				if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
				throw thenableState;
			default:
				if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
				else {
					thenableState = workInProgressRoot;
					if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
					thenableState = thenable;
					thenableState.status = "pending";
					thenableState.then(function(fulfilledValue) {
						if ("pending" === thenable.status) {
							var fulfilledThenable = thenable;
							fulfilledThenable.status = "fulfilled";
							fulfilledThenable.value = fulfilledValue;
						}
					}, function(error) {
						if ("pending" === thenable.status) {
							var rejectedThenable = thenable;
							rejectedThenable.status = "rejected";
							rejectedThenable.reason = error;
						}
					});
				}
				switch (thenable.status) {
					case "fulfilled": return thenable.value;
					case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
				}
				suspendedThenable = thenable;
				throw SuspenseException;
		}
	}
	function resolveLazy(lazyType) {
		try {
			return (0, lazyType._init)(lazyType._payload);
		} catch (x) {
			if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
			throw x;
		}
	}
	var suspendedThenable = null;
	function getSuspendedThenable() {
		if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
		var thenable = suspendedThenable;
		suspendedThenable = null;
		return thenable;
	}
	function checkIfUseWrappedInAsyncCatch(rejectedReason) {
		if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
	}
	var thenableState$1 = null, thenableIndexCounter$1 = 0;
	function unwrapThenable(thenable) {
		var index = thenableIndexCounter$1;
		thenableIndexCounter$1 += 1;
		null === thenableState$1 && (thenableState$1 = []);
		return trackUsedThenable(thenableState$1, thenable, index);
	}
	function coerceRef(workInProgress, element) {
		element = element.props.ref;
		workInProgress.ref = void 0 !== element ? element : null;
	}
	function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
		if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
		returnFiber = Object.prototype.toString.call(newChild);
		throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
	}
	function createChildReconciler(shouldTrackSideEffects) {
		function deleteChild(returnFiber, childToDelete) {
			if (shouldTrackSideEffects) {
				var deletions = returnFiber.deletions;
				null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
			}
		}
		function deleteRemainingChildren(returnFiber, currentFirstChild) {
			if (!shouldTrackSideEffects) return null;
			for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return null;
		}
		function mapRemainingChildren(currentFirstChild) {
			for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
			return existingChildren;
		}
		function useFiber(fiber, pendingProps) {
			fiber = createWorkInProgress(fiber, pendingProps);
			fiber.index = 0;
			fiber.sibling = null;
			return fiber;
		}
		function placeChild(newFiber, lastPlacedIndex, newIndex) {
			newFiber.index = newIndex;
			if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
			newIndex = newFiber.alternate;
			if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
			newFiber.flags |= 0x8000002;
			return lastPlacedIndex;
		}
		function placeSingleChild(newFiber) {
			shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 0x8000002);
			return newFiber;
		}
		function updateTextNode(returnFiber, current, textContent, lanes) {
			if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, textContent);
			current.return = returnFiber;
			return current;
		}
		function updateElement(returnFiber, current, element, lanes) {
			var elementType = element.type;
			if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
			if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
			current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
			coerceRef(current, element);
			current.return = returnFiber;
			return current;
		}
		function updatePortal(returnFiber, current, portal, lanes) {
			if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
			current = useFiber(current, portal.children || []);
			current.return = returnFiber;
			return current;
		}
		function updateFragment(returnFiber, current, fragment, lanes, key) {
			if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
			current = useFiber(current, fragment);
			current.return = returnFiber;
			return current;
		}
		function createChild(returnFiber, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
					case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
				if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateSlot(returnFiber, oldFiber, newChild, lanes) {
			var key = null !== oldFiber ? oldFiber.key : null;
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
			if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
					case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
				}
				if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
				if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return null;
		}
		function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
			if (null == newChildren) throw Error(formatProdErrorMessage(151));
			for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
				oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
				var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
				if (null === newFiber) {
					null === oldFiber && (oldFiber = nextOldFiber);
					break;
				}
				shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
				currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
				null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
				previousNewFiber = newFiber;
				oldFiber = nextOldFiber;
			}
			if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
			if (null === oldFiber) {
				for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
			shouldTrackSideEffects && oldFiber.forEach(function(child) {
				return deleteChild(returnFiber, child);
			});
			isHydrating && pushTreeFork(returnFiber, newIdx);
			return resultingFirstChild;
		}
		function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
			"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
			if ("object" === typeof newChild && null !== newChild) {
				switch (newChild.$$typeof) {
					case REACT_ELEMENT_TYPE:
						a: {
							for (var key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) {
									key = newChild.type;
									if (key === REACT_FRAGMENT_TYPE) {
										if (7 === currentFirstChild.tag) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props.children);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
									} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.props);
										coerceRef(lanes, newChild);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									}
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								} else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
						}
						return placeSingleChild(returnFiber);
					case REACT_PORTAL_TYPE:
						a: {
							for (key = newChild.key; null !== currentFirstChild;) {
								if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
									deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
									lanes = useFiber(currentFirstChild, newChild.children || []);
									lanes.return = returnFiber;
									returnFiber = lanes;
									break a;
								} else {
									deleteRemainingChildren(returnFiber, currentFirstChild);
									break;
								}
								else deleteChild(returnFiber, currentFirstChild);
								currentFirstChild = currentFirstChild.sibling;
							}
							lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
							lanes.return = returnFiber;
							returnFiber = lanes;
						}
						return placeSingleChild(returnFiber);
					case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				}
				if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
				if (getIteratorFn(newChild)) {
					key = getIteratorFn(newChild);
					if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
					newChild = key.call(newChild);
					return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
				}
				if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
				if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
				throwOnInvalidObjectTypeImpl(returnFiber, newChild);
			}
			return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
		}
		return function(returnFiber, currentFirstChild, newChild, lanes) {
			try {
				thenableIndexCounter$1 = 0;
				var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
				thenableState$1 = null;
				return firstChildFiber;
			} catch (x) {
				if (x === SuspenseException || x === SuspenseActionException) throw x;
				var fiber = createFiberImplClass(29, x, null, returnFiber.mode);
				fiber.lanes = lanes;
				fiber.return = returnFiber;
				return fiber;
			}
		};
	}
	var reconcileChildFibers = createChildReconciler(!0), mountChildFibers = createChildReconciler(!1), hasForceUpdate = !1;
	function initializeUpdateQueue(fiber) {
		fiber.updateQueue = {
			baseState: fiber.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function cloneUpdateQueue(current, workInProgress) {
		current = current.updateQueue;
		workInProgress.updateQueue === current && (workInProgress.updateQueue = {
			baseState: current.baseState,
			firstBaseUpdate: current.firstBaseUpdate,
			lastBaseUpdate: current.lastBaseUpdate,
			shared: current.shared,
			callbacks: null
		});
	}
	function createUpdate(lane) {
		return {
			lane,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function enqueueUpdate(fiber, update, lane) {
		var updateQueue = fiber.updateQueue;
		if (null === updateQueue) return null;
		updateQueue = updateQueue.shared;
		if (0 !== (executionContext & 2)) {
			var pending = updateQueue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			updateQueue.pending = update;
			update = getRootForUpdatedFiber(fiber);
			markUpdateLaneFromFiberToRoot(fiber, null, lane);
			return update;
		}
		enqueueUpdate$1(fiber, updateQueue, update, lane);
		return getRootForUpdatedFiber(fiber);
	}
	function entangleTransitions(root, fiber, lane) {
		fiber = fiber.updateQueue;
		if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
			var queueLanes = fiber.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			fiber.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
		var queue = workInProgress.updateQueue, current = workInProgress.alternate;
		if (null !== current && (current = current.updateQueue, queue === current)) {
			var newFirst = null, newLast = null;
			queue = queue.firstBaseUpdate;
			if (null !== queue) {
				do {
					var clone = {
						lane: queue.lane,
						tag: queue.tag,
						payload: queue.payload,
						callback: null,
						next: null
					};
					null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
					queue = queue.next;
				} while (null !== queue);
				null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
			} else newFirst = newLast = capturedUpdate;
			queue = {
				baseState: current.baseState,
				firstBaseUpdate: newFirst,
				lastBaseUpdate: newLast,
				shared: current.shared,
				callbacks: current.callbacks
			};
			workInProgress.updateQueue = queue;
			return;
		}
		workInProgress = queue.lastBaseUpdate;
		null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
		queue.lastBaseUpdate = capturedUpdate;
	}
	var didReadFromEntangledAsyncAction = !1;
	function suspendIfUpdateReadFromEntangledAsyncAction() {
		if (didReadFromEntangledAsyncAction) {
			var entangledActionThenable = currentEntangledActionThenable;
			if (null !== entangledActionThenable) throw entangledActionThenable;
		}
	}
	function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
		didReadFromEntangledAsyncAction = !1;
		var queue = workInProgress$jscomp$0.updateQueue;
		hasForceUpdate = !1;
		var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
		if (null !== pendingQueue) {
			queue.shared.pending = null;
			var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
			lastPendingUpdate.next = null;
			null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
			lastBaseUpdate = lastPendingUpdate;
			var current = workInProgress$jscomp$0.alternate;
			null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
		}
		if (null !== firstBaseUpdate) {
			var newState = queue.baseState;
			lastBaseUpdate = 0;
			current = firstPendingUpdate = lastPendingUpdate = null;
			pendingQueue = firstBaseUpdate;
			do {
				var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
				if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
					null !== current && (current = current.next = {
						lane: 0,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: null,
						next: null
					});
					a: {
						var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
						updateLane = props;
						var instance = instance$jscomp$0;
						switch (update.tag) {
							case 1:
								workInProgress = update.payload;
								if ("function" === typeof workInProgress) {
									newState = workInProgress.call(instance, newState, updateLane);
									break a;
								}
								newState = workInProgress;
								break a;
							case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
							case 0:
								workInProgress = update.payload;
								updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
								if (null === updateLane || void 0 === updateLane) break a;
								newState = assign({}, newState, updateLane);
								break a;
							case 2: hasForceUpdate = !0;
						}
					}
					updateLane = pendingQueue.callback;
					null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
				} else isHiddenUpdate = {
					lane: updateLane,
					tag: pendingQueue.tag,
					payload: pendingQueue.payload,
					callback: pendingQueue.callback,
					next: null
				}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
				pendingQueue = pendingQueue.next;
				if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
				else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
			} while (1);
			null === current && (lastPendingUpdate = newState);
			queue.baseState = lastPendingUpdate;
			queue.firstBaseUpdate = firstPendingUpdate;
			queue.lastBaseUpdate = current;
			null === firstBaseUpdate && (queue.shared.lanes = 0);
			workInProgressRootSkippedLanes |= lastBaseUpdate;
			workInProgress$jscomp$0.lanes = lastBaseUpdate;
			workInProgress$jscomp$0.memoizedState = newState;
		}
	}
	function callCallback(callback, context) {
		if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
		callback.call(context);
	}
	function commitCallbacks(updateQueue, context) {
		var callbacks = updateQueue.callbacks;
		if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
	}
	var currentTreeHiddenStackCursor = createCursor(null), prevEntangledRenderLanesCursor = createCursor(0);
	function pushHiddenContext(fiber, context) {
		fiber = entangledRenderLanes;
		push(prevEntangledRenderLanesCursor, fiber);
		push(currentTreeHiddenStackCursor, context);
		entangledRenderLanes = fiber | context.baseLanes;
	}
	function reuseHiddenContextOnStack() {
		push(prevEntangledRenderLanesCursor, entangledRenderLanes);
		push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
	}
	function popHiddenContext() {
		entangledRenderLanes = prevEntangledRenderLanesCursor.current;
		pop(currentTreeHiddenStackCursor);
		pop(prevEntangledRenderLanesCursor);
	}
	var suspenseHandlerStackCursor = createCursor(null), shellBoundary = null;
	function pushPrimaryTreeSuspenseHandler(handler) {
		var current = handler.alternate;
		push(suspenseStackCursor, suspenseStackCursor.current & 1);
		push(suspenseHandlerStackCursor, handler);
		null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
	}
	function pushDehydratedActivitySuspenseHandler(fiber) {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, fiber);
		null === shellBoundary && (shellBoundary = fiber);
	}
	function pushOffscreenSuspenseHandler(fiber) {
		22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
	}
	function reuseSuspenseHandlerOnStack() {
		push(suspenseStackCursor, suspenseStackCursor.current);
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
	}
	function popSuspenseHandler(fiber) {
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
		pop(suspenseStackCursor);
	}
	var suspenseStackCursor = createCursor(0);
	function pushSuspenseListContext(fiber, newContext) {
		push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		push(suspenseStackCursor, newContext);
	}
	function popSuspenseListContext(fiber) {
		pop(suspenseStackCursor);
		pop(suspenseHandlerStackCursor);
		shellBoundary === fiber && (shellBoundary = null);
	}
	function findFirstSuspended(row) {
		for (var node = row; null !== node;) {
			if (13 === node.tag) {
				var state = node.memoizedState;
				if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
			} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
				if (0 !== (node.flags & 128)) return node;
			} else if (null !== node.child) {
				node.child.return = node;
				node = node.child;
				continue;
			}
			if (node === row) break;
			for (; null === node.sibling;) {
				if (null === node.return || node.return === row) return null;
				node = node.return;
			}
			node.sibling.return = node.return;
			node = node.sibling;
		}
		return null;
	}
	var renderLanes = 0, currentlyRenderingFiber = null, currentHook = null, workInProgressHook = null, didScheduleRenderPhaseUpdate = !1, didScheduleRenderPhaseUpdateDuringThisPass = !1, shouldDoubleInvokeUserFnsInHooksDEV = !1, localIdCounter = 0, thenableIndexCounter = 0, thenableState = null, globalClientIdCounter = 0;
	function throwInvalidHookError() {
		throw Error(formatProdErrorMessage(321));
	}
	function areHookInputsEqual(nextDeps, prevDeps) {
		if (null === prevDeps) return !1;
		for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
		return !0;
	}
	function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
		renderLanes = nextRenderLanes;
		currentlyRenderingFiber = workInProgress;
		workInProgress.memoizedState = null;
		workInProgress.updateQueue = null;
		workInProgress.lanes = 0;
		ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		nextRenderLanes = Component(props, secondArg);
		shouldDoubleInvokeUserFnsInHooksDEV = !1;
		didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
		finishRenderingHooks(current);
		return nextRenderLanes;
	}
	function finishRenderingHooks(current) {
		ReactSharedInternals.H = ContextOnlyDispatcher;
		var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdate = !1;
		thenableIndexCounter = 0;
		thenableState = null;
		if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
		null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
	}
	function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
		currentlyRenderingFiber = workInProgress;
		var numberOfReRenders = 0;
		do {
			didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
			thenableIndexCounter = 0;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
			numberOfReRenders += 1;
			workInProgressHook = currentHook = null;
			if (null != workInProgress.updateQueue) {
				var children = workInProgress.updateQueue;
				children.lastEffect = null;
				children.events = null;
				children.stores = null;
				null != children.memoCache && (children.memoCache.index = 0);
			}
			ReactSharedInternals.H = HooksDispatcherOnRerender;
			children = Component(props, secondArg);
		} while (didScheduleRenderPhaseUpdateDuringThisPass);
		return children;
	}
	function TransitionAwareHostComponent() {
		var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
		maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
		dispatcher = dispatcher.useState()[0];
		(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
		return maybeThenable;
	}
	function checkDidRenderIdHook() {
		var didRenderIdHook = 0 !== localIdCounter;
		localIdCounter = 0;
		return didRenderIdHook;
	}
	function bailoutHooks(current, workInProgress, lanes) {
		workInProgress.updateQueue = current.updateQueue;
		workInProgress.flags &= -2053;
		current.lanes &= ~lanes;
	}
	function resetHooksOnUnwind(workInProgress) {
		if (didScheduleRenderPhaseUpdate) {
			for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
				var queue = workInProgress.queue;
				null !== queue && (queue.pending = null);
				workInProgress = workInProgress.next;
			}
			didScheduleRenderPhaseUpdate = !1;
		}
		renderLanes = 0;
		workInProgressHook = currentHook = currentlyRenderingFiber = null;
		didScheduleRenderPhaseUpdateDuringThisPass = !1;
		thenableIndexCounter = localIdCounter = 0;
		thenableState = null;
	}
	function mountWorkInProgressHook() {
		var hook = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
		return workInProgressHook;
	}
	function updateWorkInProgressHook() {
		if (null === currentHook) {
			var nextCurrentHook = currentlyRenderingFiber.alternate;
			nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
		} else nextCurrentHook = currentHook.next;
		var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
		if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
		else {
			if (null === nextCurrentHook) {
				if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
				throw Error(formatProdErrorMessage(310));
			}
			currentHook = nextCurrentHook;
			nextCurrentHook = {
				memoizedState: currentHook.memoizedState,
				baseState: currentHook.baseState,
				baseQueue: currentHook.baseQueue,
				queue: currentHook.queue,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
		}
		return workInProgressHook;
	}
	function createFunctionComponentUpdateQueue() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function useThenable(thenable) {
		var index = thenableIndexCounter;
		thenableIndexCounter += 1;
		null === thenableState && (thenableState = []);
		thenable = trackUsedThenable(thenableState, thenable, index);
		index = currentlyRenderingFiber;
		null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
		return thenable;
	}
	function use(usable) {
		if (null !== usable && "object" === typeof usable) {
			if ("function" === typeof usable.then) return useThenable(usable);
			if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
			if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
		}
		throw Error(formatProdErrorMessage(438, String(usable)));
	}
	function useMemoCache(size) {
		var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
		null !== updateQueue && (memoCache = updateQueue.memoCache);
		if (null == memoCache) {
			var current = currentlyRenderingFiber.alternate;
			null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
				data: current.data.map(function(array) {
					return array.slice();
				}),
				index: 0
			})));
		}
		memoCache ??= {
			data: [],
			index: 0
		};
		null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
		updateQueue.memoCache = memoCache;
		updateQueue = memoCache.data[memoCache.index];
		if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
		memoCache.index++;
		return updateQueue;
	}
	function basicStateReducer(state, action) {
		return "function" === typeof action ? action(state) : action;
	}
	function updateReducer(reducer) {
		return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
	}
	function updateReducerImpl(hook, current, reducer) {
		var queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
		if (null !== pendingQueue) {
			if (null !== baseQueue) {
				var baseFirst = baseQueue.next;
				baseQueue.next = pendingQueue.next;
				pendingQueue.next = baseFirst;
			}
			current.baseQueue = baseQueue = pendingQueue;
			queue.pending = null;
		}
		pendingQueue = hook.baseState;
		if (null === baseQueue) hook.memoizedState = pendingQueue;
		else {
			current = baseQueue.next;
			var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$64 = !1;
			do {
				var updateLane = update.lane & -536870913;
				if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
					var revertLane = update.revertLane;
					if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
					else if ((renderLanes & revertLane) === revertLane) {
						update = update.next;
						revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$64 = !0);
						continue;
					} else updateLane = {
						lane: 0,
						revertLane: update.revertLane,
						gesture: null,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
					updateLane = update.action;
					shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
					pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
				} else revertLane = {
					lane: updateLane,
					revertLane: update.revertLane,
					gesture: update.gesture,
					action: update.action,
					hasEagerState: update.hasEagerState,
					eagerState: update.eagerState,
					next: null
				}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
				update = update.next;
			} while (null !== update && update !== current);
			null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
			if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$64 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
			hook.memoizedState = pendingQueue;
			hook.baseState = baseFirst;
			hook.baseQueue = newBaseQueueLast;
			queue.lastRenderedState = pendingQueue;
		}
		null === baseQueue && (queue.lanes = 0);
		return [hook.memoizedState, queue.dispatch];
	}
	function rerenderReducer(reducer) {
		var hook = updateWorkInProgressHook(), queue = hook.queue;
		if (null === queue) throw Error(formatProdErrorMessage(311));
		queue.lastRenderedReducer = reducer;
		var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
		if (null !== lastRenderPhaseUpdate) {
			queue.pending = null;
			var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
			do
				newState = reducer(newState, update.action), update = update.next;
			while (update !== lastRenderPhaseUpdate);
			objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
			hook.memoizedState = newState;
			null === hook.baseQueue && (hook.baseState = newState);
			queue.lastRenderedState = newState;
		}
		return [newState, dispatch];
	}
	function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
		var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
		if (isHydrating$jscomp$0) {
			if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
			getServerSnapshot = getServerSnapshot();
		} else getServerSnapshot = getSnapshot();
		var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
		snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
		hook = hook.queue;
		updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
		subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
		pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
		if (subscribe) {
			fiber.flags |= 2048;
			if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
			isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
		}
		return getServerSnapshot;
	}
	function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
		fiber.flags |= 16384;
		fiber = {
			getSnapshot,
			value: renderedSnapshot
		};
		getSnapshot = currentlyRenderingFiber.updateQueue;
		null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
	}
	function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
		inst.value = nextSnapshot;
		inst.getSnapshot = getSnapshot;
		checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
	}
	function subscribeToStore(fiber, inst, subscribe) {
		return subscribe(function() {
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		});
	}
	function checkIfSnapshotChanged(inst) {
		var latestGetSnapshot = inst.getSnapshot;
		inst = inst.value;
		try {
			var nextValue = latestGetSnapshot();
			return !objectIs(inst, nextValue);
		} catch (error) {
			return !0;
		}
	}
	function forceStoreRerender(fiber) {
		var root = enqueueConcurrentRenderForLane(fiber, 2);
		null !== root && scheduleUpdateOnFiber(root, fiber, 2);
	}
	function mountStateImpl(initialState) {
		var hook = mountWorkInProgressHook();
		if ("function" === typeof initialState) {
			var initialStateInitializer = initialState;
			initialState = initialStateInitializer();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					initialStateInitializer();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
		}
		hook.memoizedState = hook.baseState = initialState;
		hook.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: basicStateReducer,
			lastRenderedState: initialState
		};
		return hook;
	}
	function updateOptimisticImpl(hook, current, passthrough, reducer) {
		hook.baseState = passthrough;
		return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
	}
	function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
		if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
		fiber = actionQueue.action;
		if (null !== fiber) {
			var actionNode = {
				payload,
				action: fiber,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(listener) {
					actionNode.listeners.push(listener);
				}
			};
			null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
			setState(actionNode);
			setPendingState = actionQueue.pending;
			null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
		}
	}
	function runActionStateAction(actionQueue, node) {
		var action = node.action, payload = node.payload, prevState = actionQueue.state;
		if (node.isTransition) {
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			try {
				var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				handleActionReturnValue(actionQueue, node, returnValue);
			} catch (error) {
				onActionError(actionQueue, node, error);
			} finally {
				null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		} else try {
			prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
		} catch (error$70) {
			onActionError(actionQueue, node, error$70);
		}
	}
	function handleActionReturnValue(actionQueue, node, returnValue) {
		null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
			onActionSuccess(actionQueue, node, nextState);
		}, function(error) {
			return onActionError(actionQueue, node, error);
		}) : onActionSuccess(actionQueue, node, returnValue);
	}
	function onActionSuccess(actionQueue, actionNode, nextState) {
		actionNode.status = "fulfilled";
		actionNode.value = nextState;
		notifyActionListeners(actionNode);
		actionQueue.state = nextState;
		actionNode = actionQueue.pending;
		null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
	}
	function onActionError(actionQueue, actionNode, error) {
		var last = actionQueue.pending;
		actionQueue.pending = null;
		if (null !== last) {
			last = last.next;
			do
				actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
			while (actionNode !== last);
		}
		actionQueue.action = null;
	}
	function notifyActionListeners(actionNode) {
		actionNode = actionNode.listeners;
		for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
	}
	function actionStateReducer(oldState, newState) {
		return newState;
	}
	function mountActionState(action, initialStateProp) {
		if (isHydrating) {
			var ssrFormState = workInProgressRoot.formState;
			if (null !== ssrFormState) {
				a: {
					var JSCompiler_inline_result = currentlyRenderingFiber;
					if (isHydrating) {
						if (nextHydratableInstance) {
							b: {
								var JSCompiler_inline_result$jscomp$0 = nextHydratableInstance;
								for (var inRootOrSingleton = rootOrSingletonContext; 8 !== JSCompiler_inline_result$jscomp$0.nodeType;) {
									if (!inRootOrSingleton) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
									JSCompiler_inline_result$jscomp$0 = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
									if (null === JSCompiler_inline_result$jscomp$0) {
										JSCompiler_inline_result$jscomp$0 = null;
										break b;
									}
								}
								inRootOrSingleton = JSCompiler_inline_result$jscomp$0.data;
								JSCompiler_inline_result$jscomp$0 = "F!" === inRootOrSingleton || "F" === inRootOrSingleton ? JSCompiler_inline_result$jscomp$0 : null;
							}
							if (JSCompiler_inline_result$jscomp$0) {
								nextHydratableInstance = getNextHydratable(JSCompiler_inline_result$jscomp$0.nextSibling);
								JSCompiler_inline_result = "F!" === JSCompiler_inline_result$jscomp$0.data;
								break a;
							}
						}
						throwOnHydrationMismatch(JSCompiler_inline_result);
					}
					JSCompiler_inline_result = !1;
				}
				JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
			}
		}
		ssrFormState = mountWorkInProgressHook();
		ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
		JSCompiler_inline_result = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: actionStateReducer,
			lastRenderedState: initialStateProp
		};
		ssrFormState.queue = JSCompiler_inline_result;
		ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
		JSCompiler_inline_result.dispatch = ssrFormState;
		JSCompiler_inline_result = mountStateImpl(!1);
		inRootOrSingleton = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
		JSCompiler_inline_result = mountWorkInProgressHook();
		JSCompiler_inline_result$jscomp$0 = {
			state: initialStateProp,
			dispatch: null,
			action,
			pending: null
		};
		JSCompiler_inline_result.queue = JSCompiler_inline_result$jscomp$0;
		ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result$jscomp$0, inRootOrSingleton, ssrFormState);
		JSCompiler_inline_result$jscomp$0.dispatch = ssrFormState;
		JSCompiler_inline_result.memoizedState = action;
		return [
			initialStateProp,
			ssrFormState,
			!1
		];
	}
	function updateActionState(action) {
		return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
	}
	function updateActionStateImpl(stateHook, currentStateHook, action) {
		currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
		stateHook = updateReducer(basicStateReducer)[0];
		if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
			var state = useThenable(currentStateHook);
		} catch (x) {
			if (x === SuspenseException) throw SuspenseActionException;
			throw x;
		}
		else state = currentStateHook;
		currentStateHook = updateWorkInProgressHook();
		var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
		action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
		return [
			state,
			dispatch,
			stateHook
		];
	}
	function actionStateActionEffect(actionQueue, action) {
		actionQueue.action = action;
	}
	function rerenderActionState(action) {
		var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
		if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
		updateWorkInProgressHook();
		stateHook = stateHook.memoizedState;
		currentStateHook = updateWorkInProgressHook();
		var dispatch = currentStateHook.queue.dispatch;
		currentStateHook.memoizedState = action;
		return [
			stateHook,
			dispatch,
			!1
		];
	}
	function pushSimpleEffect(tag, inst, create, deps) {
		tag = {
			tag,
			create,
			deps,
			inst,
			next: null
		};
		inst = currentlyRenderingFiber.updateQueue;
		null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
		create = inst.lastEffect;
		null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
		return tag;
	}
	function updateRef() {
		return updateWorkInProgressHook().memoizedState;
	}
	function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = mountWorkInProgressHook();
		currentlyRenderingFiber.flags |= fiberFlags;
		hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
	}
	function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var inst = hook.memoizedState.inst;
		null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
	}
	function mountEffect(create, deps) {
		mountEffectImpl(8390656, 8, create, deps);
	}
	function updateEffect(create, deps) {
		updateEffectImpl(2048, 8, create, deps);
	}
	function useEffectEventImpl(payload) {
		currentlyRenderingFiber.flags |= 4;
		var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
		if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
		else {
			var events = componentUpdateQueue.events;
			null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
		}
	}
	function updateEvent(callback) {
		var ref = updateWorkInProgressHook().memoizedState;
		useEffectEventImpl({
			ref,
			nextImpl: callback
		});
		return function() {
			if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
			return ref.impl.apply(void 0, arguments);
		};
	}
	function updateInsertionEffect(create, deps) {
		return updateEffectImpl(4, 2, create, deps);
	}
	function updateLayoutEffect(create, deps) {
		return updateEffectImpl(4, 4, create, deps);
	}
	function imperativeHandleEffect(create, ref) {
		if ("function" === typeof ref) {
			create = create();
			var refCleanup = ref(create);
			return function() {
				"function" === typeof refCleanup ? refCleanup() : ref(null);
			};
		}
		if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
			ref.current = null;
		};
	}
	function updateImperativeHandle(ref, create, deps) {
		deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
		updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
	}
	function mountDebugValue() {}
	function updateCallback(callback, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		hook.memoizedState = [callback, deps];
		return callback;
	}
	function updateMemo(nextCreate, deps) {
		var hook = updateWorkInProgressHook();
		deps = void 0 === deps ? null : deps;
		var prevState = hook.memoizedState;
		if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
		prevState = nextCreate();
		if (shouldDoubleInvokeUserFnsInHooksDEV) {
			setIsStrictModeForDevtools(!0);
			try {
				nextCreate();
			} finally {
				setIsStrictModeForDevtools(!1);
			}
		}
		hook.memoizedState = [prevState, deps];
		return prevState;
	}
	function mountDeferredValueImpl(hook, value, initialValue) {
		if (void 0 === initialValue || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
		hook.memoizedState = initialValue;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return initialValue;
	}
	function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
		if (objectIs(value, prevValue)) return value;
		if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
		if (0 === (renderLanes & 106) || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
		hook = requestDeferredLane();
		currentlyRenderingFiber.lanes |= hook;
		workInProgressRootSkippedLanes |= hook;
		return prevValue;
	}
	function startTransition(fiber, queue, pendingState, finishedState, callback) {
		var previousPriority = ReactDOMSharedInternals.p;
		ReactDOMSharedInternals.p = 0 !== previousPriority && 8 > previousPriority ? previousPriority : 8;
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		dispatchOptimisticSetState(fiber, !1, queue, pendingState);
		try {
			var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
			else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
		} catch (error) {
			dispatchSetStateInternal(fiber, queue, {
				then: function() {},
				status: "rejected",
				reason: error
			}, requestUpdateLane());
		} finally {
			ReactDOMSharedInternals.p = previousPriority, null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function noop() {}
	function startHostTransition(formFiber, pendingState, action, formData) {
		if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
		startTransition(formFiber, ensureFormComponentIsStateful(formFiber).queue, pendingState, sharedNotPendingObject, null === action ? noop : function() {
			requestFormReset$1(formFiber);
			return action(formData);
		});
	}
	function ensureFormComponentIsStateful(formFiber) {
		var existingStateHook = formFiber.memoizedState;
		if (null !== existingStateHook) return existingStateHook;
		existingStateHook = {
			memoizedState: sharedNotPendingObject,
			baseState: sharedNotPendingObject,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: sharedNotPendingObject
			},
			next: null
		};
		var initialResetState = {};
		existingStateHook.next = {
			memoizedState: initialResetState,
			baseState: initialResetState,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialResetState
			},
			next: null
		};
		formFiber.memoizedState = existingStateHook;
		formFiber = formFiber.alternate;
		null !== formFiber && (formFiber.memoizedState = existingStateHook);
		return existingStateHook;
	}
	function requestFormReset$1(formFiber) {
		var stateHook = ensureFormComponentIsStateful(formFiber);
		null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
		dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
	}
	function useHostTransitionStatus() {
		return readContext(HostTransitionContext);
	}
	function updateId() {
		return updateWorkInProgressHook().memoizedState;
	}
	function updateRefresh() {
		return updateWorkInProgressHook().memoizedState;
	}
	function refreshCache(fiber) {
		for (var provider = fiber.return; null !== provider;) {
			switch (provider.tag) {
				case 24:
				case 3:
					var lane = requestUpdateLane();
					fiber = createUpdate(lane);
					var root$73 = enqueueUpdate(provider, fiber, lane);
					null !== root$73 && (scheduleUpdateOnFiber(root$73, provider, lane), entangleTransitions(root$73, provider, lane));
					provider = { cache: createCache() };
					fiber.payload = provider;
					return;
			}
			provider = provider.return;
		}
	}
	function dispatchReducerAction(fiber, queue, action) {
		var lane = requestUpdateLane();
		action = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
	}
	function dispatchSetState(fiber, queue, action) {
		dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
	}
	function dispatchSetStateInternal(fiber, queue, action, lane) {
		var update = {
			lane,
			revertLane: 0,
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
		else {
			var alternate = fiber.alternate;
			if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
				var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
				update.hasEagerState = !0;
				update.eagerState = eagerState;
				if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
			} catch (error) {}
			action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
			if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
		}
		return !1;
	}
	function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
		action = {
			lane: 2,
			revertLane: requestTransitionLane(),
			gesture: null,
			action,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (isRenderPhaseUpdate(fiber)) {
			if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
		} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
	}
	function isRenderPhaseUpdate(fiber) {
		var alternate = fiber.alternate;
		return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
	}
	function enqueueRenderPhaseUpdate(queue, update) {
		didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
		var pending = queue.pending;
		null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
		queue.pending = update;
	}
	function entangleTransitionUpdate(root, queue, lane) {
		if (0 !== (lane & 4194048)) {
			var queueLanes = queue.lanes;
			queueLanes &= root.pendingLanes;
			lane |= queueLanes;
			queue.lanes = lane;
			markRootEntangled(root, lane);
		}
	}
	var ContextOnlyDispatcher = {
		readContext,
		use,
		useCallback: throwInvalidHookError,
		useContext: throwInvalidHookError,
		useEffect: throwInvalidHookError,
		useImperativeHandle: throwInvalidHookError,
		useLayoutEffect: throwInvalidHookError,
		useInsertionEffect: throwInvalidHookError,
		useMemo: throwInvalidHookError,
		useReducer: throwInvalidHookError,
		useRef: throwInvalidHookError,
		useState: throwInvalidHookError,
		useDebugValue: throwInvalidHookError,
		useDeferredValue: throwInvalidHookError,
		useTransition: throwInvalidHookError,
		useSyncExternalStore: throwInvalidHookError,
		useId: throwInvalidHookError,
		useHostTransitionStatus: throwInvalidHookError,
		useFormState: throwInvalidHookError,
		useActionState: throwInvalidHookError,
		useOptimistic: throwInvalidHookError,
		useMemoCache: throwInvalidHookError,
		useCacheRefresh: throwInvalidHookError,
		useEffectEvent: throwInvalidHookError
	}, HooksDispatcherOnMount = {
		readContext,
		use,
		useCallback: function(callback, deps) {
			mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
			return callback;
		},
		useContext: readContext,
		useEffect: mountEffect,
		useImperativeHandle: function(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		},
		useLayoutEffect: function(create, deps) {
			return mountEffectImpl(4194308, 4, create, deps);
		},
		useInsertionEffect: function(create, deps) {
			mountEffectImpl(4, 2, create, deps);
		},
		useMemo: function(nextCreate, deps) {
			var hook = mountWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var nextValue = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [nextValue, deps];
			return nextValue;
		},
		useReducer: function(reducer, initialArg, init) {
			var hook = mountWorkInProgressHook();
			if (void 0 !== init) {
				var initialState = init(initialArg);
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						init(initialArg);
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			} else initialState = initialArg;
			hook.memoizedState = hook.baseState = initialState;
			reducer = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: reducer,
				lastRenderedState: initialState
			};
			hook.queue = reducer;
			reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
			return [hook.memoizedState, reducer];
		},
		useRef: function(initialValue) {
			var hook = mountWorkInProgressHook();
			initialValue = { current: initialValue };
			return hook.memoizedState = initialValue;
		},
		useState: function(initialState) {
			initialState = mountStateImpl(initialState);
			var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
			queue.dispatch = dispatch;
			return [initialState.memoizedState, dispatch];
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
		},
		useTransition: function() {
			var stateHook = mountStateImpl(!1);
			stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
			mountWorkInProgressHook().memoizedState = stateHook;
			return [!1, stateHook];
		},
		useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
			if (isHydrating) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else {
				getServerSnapshot = getSnapshot();
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			hook.memoizedState = getServerSnapshot;
			var inst = {
				value: getServerSnapshot,
				getSnapshot
			};
			hook.queue = inst;
			mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
			fiber.flags |= 2048;
			pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
			return getServerSnapshot;
		},
		useId: function() {
			var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
			if (isHydrating) {
				var JSCompiler_inline_result = treeContextOverflow;
				var idWithLeadingBit = treeContextId;
				JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
				identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
				JSCompiler_inline_result = localIdCounter++;
				0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
				identifierPrefix += "_";
			} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
			return hook.memoizedState = identifierPrefix;
		},
		useHostTransitionStatus,
		useFormState: mountActionState,
		useActionState: mountActionState,
		useOptimistic: function(passthrough) {
			var hook = mountWorkInProgressHook();
			hook.memoizedState = hook.baseState = passthrough;
			var queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			hook.queue = queue;
			hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
			queue.dispatch = hook;
			return [passthrough, hook];
		},
		useMemoCache,
		useCacheRefresh: function() {
			return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
		},
		useEffectEvent: function(callback) {
			var hook = mountWorkInProgressHook(), ref = { impl: callback };
			hook.memoizedState = ref;
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
	}, HooksDispatcherOnUpdate = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: updateReducer,
		useRef: updateRef,
		useState: function() {
			return updateReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: updateActionState,
		useActionState: updateActionState,
		useOptimistic: function(passthrough, reducer) {
			return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	}, HooksDispatcherOnRerender = {
		readContext,
		use,
		useCallback: updateCallback,
		useContext: readContext,
		useEffect: updateEffect,
		useImperativeHandle: updateImperativeHandle,
		useInsertionEffect: updateInsertionEffect,
		useLayoutEffect: updateLayoutEffect,
		useMemo: updateMemo,
		useReducer: rerenderReducer,
		useRef: updateRef,
		useState: function() {
			return rerenderReducer(basicStateReducer);
		},
		useDebugValue: mountDebugValue,
		useDeferredValue: function(value, initialValue) {
			var hook = updateWorkInProgressHook();
			return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
		},
		useTransition: function() {
			var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
			return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
		},
		useSyncExternalStore: updateSyncExternalStore,
		useId: updateId,
		useHostTransitionStatus,
		useFormState: rerenderActionState,
		useActionState: rerenderActionState,
		useOptimistic: function(passthrough, reducer) {
			var hook = updateWorkInProgressHook();
			if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
			hook.baseState = passthrough;
			return [passthrough, hook.queue.dispatch];
		},
		useMemoCache,
		useCacheRefresh: updateRefresh,
		useEffectEvent: updateEvent
	};
	function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
		ctor = workInProgress.memoizedState;
		getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
		getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
		workInProgress.memoizedState = getDerivedStateFromProps;
		0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
	}
	var classComponentUpdater = {
		enqueueSetState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueReplaceState: function(inst, payload, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 1;
			update.payload = payload;
			void 0 !== callback && null !== callback && (update.callback = callback);
			payload = enqueueUpdate(inst, update, lane);
			null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
		},
		enqueueForceUpdate: function(inst, callback) {
			inst = inst._reactInternals;
			var lane = requestUpdateLane(), update = createUpdate(lane);
			update.tag = 2;
			void 0 !== callback && null !== callback && (update.callback = callback);
			callback = enqueueUpdate(inst, update, lane);
			null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
		}
	};
	function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
		workInProgress = workInProgress.stateNode;
		return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
	}
	function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
		workInProgress = instance.state;
		"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
		"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
		instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
	}
	function resolveClassComponentProps(Component, baseProps) {
		var newProps = baseProps;
		if ("ref" in baseProps) {
			newProps = {};
			for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
		}
		if (Component = Component.defaultProps) {
			newProps === baseProps && (newProps = assign({}, newProps));
			for (var propName$77 in Component) void 0 === newProps[propName$77] && (newProps[propName$77] = Component[propName$77]);
		}
		return newProps;
	}
	function defaultOnUncaughtError(error) {
		reportGlobalError(error);
	}
	function defaultOnCaughtError(error) {
		console.error(error);
	}
	function defaultOnRecoverableError(error) {
		reportGlobalError(error);
	}
	function logUncaughtError(root, errorInfo) {
		try {
			(0, root.onUncaughtError)(errorInfo.value, { componentStack: errorInfo.stack });
		} catch (e$78) {
			setTimeout(function() {
				throw e$78;
			});
		}
	}
	function logCaughtError(root, boundary, errorInfo) {
		try {
			(0, root.onCaughtError)(errorInfo.value, {
				componentStack: errorInfo.stack,
				errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
			});
		} catch (e$79) {
			setTimeout(function() {
				throw e$79;
			});
		}
	}
	function createRootErrorUpdate(root, errorInfo, lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		lane.payload = { element: null };
		lane.callback = function() {
			logUncaughtError(root, errorInfo);
		};
		return lane;
	}
	function createClassErrorUpdate(lane) {
		lane = createUpdate(lane);
		lane.tag = 3;
		return lane;
	}
	function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
		var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
		if ("function" === typeof getDerivedStateFromError) {
			var error = errorInfo.value;
			update.payload = function() {
				return getDerivedStateFromError(error);
			};
			update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
			};
		}
		var inst = fiber.stateNode;
		null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
			logCaughtError(root, fiber, errorInfo);
			"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
			var stack = errorInfo.stack;
			this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
		});
	}
	function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
		sourceFiber.flags |= 32768;
		if (null !== value && "object" === typeof value && "function" === typeof value.then) {
			returnFiber = sourceFiber.alternate;
			null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
			sourceFiber = suspenseHandlerStackCursor.current;
			if (null !== sourceFiber) {
				switch (sourceFiber.tag) {
					case 31:
					case 13:
					case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
					case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([value])
					}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
				}
				throw Error(formatProdErrorMessage(435, sourceFiber.tag));
			}
			attachPingListener(root, value, rootRenderLanes);
			renderDidSuspendDelayIfPossible();
			return !1;
		}
		if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
		var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
		wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
		null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
		4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
		if (null === returnFiber) return !0;
		value = createCapturedValueAtFiber(value, sourceFiber);
		sourceFiber = returnFiber;
		do {
			switch (sourceFiber.tag) {
				case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
				case 1:
					returnFiber = sourceFiber.type;
					wrapperError = sourceFiber.stateNode;
					if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
					break;
				case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
			}
			sourceFiber = sourceFiber.return;
		} while (null !== sourceFiber);
		return !1;
	}
	var SelectiveHydrationException = Error(formatProdErrorMessage(461)), didReceiveUpdate = !1;
	function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
		workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
	}
	function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
		Component = Component.render;
		var ref = workInProgress.ref;
		if ("ref" in nextProps) {
			var propsWithoutRef = {};
			for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
		} else propsWithoutRef = nextProps;
		prepareToReadContext(workInProgress);
		nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
		key = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && key && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null === current) {
			var type = Component.type;
			if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
			current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		type = current.child;
		if (!checkScheduledUpdateOrContext(current, renderLanes)) {
			var prevProps = type.memoizedProps;
			Component = Component.compare;
			Component = null !== Component ? Component : shallowEqual;
			if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		workInProgress.flags |= 1;
		current = createWorkInProgress(type, nextProps);
		current.ref = workInProgress.ref;
		current.return = workInProgress;
		return workInProgress.child = current;
	}
	function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
		if (null !== current) {
			var prevProps = current.memoizedProps;
			if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
			else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
	}
	function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
		var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
		null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		if ("hidden" === nextProps.mode) {
			if (0 !== (workInProgress.flags & 128)) {
				prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
				if (null !== current) {
					nextProps = workInProgress.child = current.child;
					for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
					nextProps = nextChildren & ~prevState;
				} else nextProps = 0, workInProgress.child = null;
				return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
			}
			if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
			else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
		} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	function bailoutOffscreenComponent(current, workInProgress) {
		null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		});
		return workInProgress.sibling;
	}
	function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
		var JSCompiler_inline_result = peekCacheFromPool();
		JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
			parent: CacheContext._currentValue,
			pool: JSCompiler_inline_result
		};
		workInProgress.memoizedState = {
			baseLanes: nextBaseLanes,
			cachePool: JSCompiler_inline_result
		};
		null !== current && pushTransition(workInProgress, null);
		reuseHiddenContextOnStack();
		pushOffscreenSuspenseHandler(workInProgress);
		null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
		workInProgress.childLanes = remainingChildLanes;
		return null;
	}
	function mountActivityChildren(workInProgress, nextProps) {
		nextProps = mountWorkInProgressOffscreenFiber({
			mode: nextProps.mode,
			children: nextProps.children
		}, workInProgress.mode);
		nextProps.ref = workInProgress.ref;
		workInProgress.child = nextProps;
		nextProps.return = workInProgress;
		return nextProps;
	}
	function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
		current.flags |= 2;
		popSuspenseHandler(workInProgress);
		workInProgress.memoizedState = null;
		return current;
	}
	function updateActivityComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
		workInProgress.flags &= -129;
		if (null === current) {
			if (isHydrating) {
				if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, bailoutOffscreenComponent(null, current);
				pushDehydratedActivitySuspenseHandler(workInProgress);
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" === current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				workInProgress.lanes = 536870912;
				return null;
			}
			return mountActivityChildren(workInProgress, nextProps);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated = prevState.dehydrated;
			pushDehydratedActivitySuspenseHandler(workInProgress);
			if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
			else throw Error(formatProdErrorMessage(558));
			else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
				if (null === currentTreeHiddenStackCursor.current) {
					nextProps = workInProgressRoot;
					if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
					renderDidSuspendDelayIfPossible();
				}
				workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
			} else current = prevState.treeContext, nextHydratableInstance = getNextHydratable(dehydrated.nextSibling), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 0x8001000;
			return workInProgress;
		}
		current = createWorkInProgress(current.child, {
			mode: nextProps.mode,
			children: nextProps.children
		});
		current.ref = workInProgress.ref;
		workInProgress.child = current;
		current.return = workInProgress;
		return current;
	}
	function markRef(current, workInProgress) {
		var ref = workInProgress.ref;
		if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
		else {
			if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
			if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
		}
	}
	function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
		nextProps = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, Component, renderLanes);
		return workInProgress.child;
	}
	function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
		prepareToReadContext(workInProgress);
		workInProgress.updateQueue = null;
		nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
		finishRenderingHooks(current);
		Component = checkDidRenderIdHook();
		if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		isHydrating && Component && pushMaterializedTreeId(workInProgress);
		workInProgress.flags |= 1;
		reconcileChildren(current, workInProgress, nextProps, renderLanes);
		return workInProgress.child;
	}
	function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
		prepareToReadContext(workInProgress);
		if (null === workInProgress.stateNode) {
			var context = emptyContextObject, contextType = Component.contextType;
			"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
			context = new Component(nextProps, context);
			workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
			context.updater = classComponentUpdater;
			workInProgress.stateNode = context;
			context._reactInternals = workInProgress;
			context = workInProgress.stateNode;
			context.props = nextProps;
			context.state = workInProgress.memoizedState;
			context.refs = {};
			initializeUpdateQueue(workInProgress);
			contextType = Component.contextType;
			context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
			context.state = workInProgress.memoizedState;
			contextType = Component.getDerivedStateFromProps;
			"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
			"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
			"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
			nextProps = !0;
		} else if (null === current) {
			context = workInProgress.stateNode;
			var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
			context.props = oldProps;
			var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
			contextType = emptyContextObject;
			"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
			var getDerivedStateFromProps = Component.getDerivedStateFromProps;
			contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
			unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
			contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
			hasForceUpdate = !1;
			var oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			oldContext = workInProgress.memoizedState;
			unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
		} else {
			context = workInProgress.stateNode;
			cloneUpdateQueue(current, workInProgress);
			contextType = workInProgress.memoizedProps;
			contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
			context.props = contextType$jscomp$0;
			getDerivedStateFromProps = workInProgress.pendingProps;
			oldState = context.context;
			oldContext = Component.contextType;
			oldProps = emptyContextObject;
			"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
			unresolvedOldProps = Component.getDerivedStateFromProps;
			(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
			hasForceUpdate = !1;
			oldState = workInProgress.memoizedState;
			context.state = oldState;
			processUpdateQueue(workInProgress, nextProps, context, renderLanes);
			suspendIfUpdateReadFromEntangledAsyncAction();
			var newState = workInProgress.memoizedState;
			contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
		}
		context = nextProps;
		markRef(current, workInProgress);
		nextProps = 0 !== (workInProgress.flags & 128);
		context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		return current;
	}
	function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
		resetHydrationState();
		workInProgress.flags |= 256;
		reconcileChildren(current, workInProgress, nextChildren, renderLanes);
		return workInProgress.child;
	}
	var SUSPENDED_MARKER = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function mountSuspenseOffscreenState(renderLanes) {
		return {
			baseLanes: renderLanes,
			cachePool: getSuspendedCache()
		};
	}
	function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
		current = null !== current ? current.childLanes & ~renderLanes : 0;
		primaryTreeDidDefer && (current |= workInProgressDeferredLane);
		return current;
	}
	function updateSuspenseComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
		(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
		JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
		JSCompiler_temp = 0 !== (workInProgress.flags & 32);
		workInProgress.flags &= -33;
		if (null === current) {
			if (isHydrating) {
				showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
				(current = nextHydratableInstance) ? (current = canHydrateHydrationBoundary(current, rootOrSingletonContext), current = null !== current && "&" !== current.data ? current : null, null !== current && (workInProgress.memoizedState = {
					dehydrated: current,
					treeContext: null !== treeContextProvider ? {
						id: treeContextId,
						overflow: treeContextOverflow
					} : null,
					retryLane: 536870912,
					hydrationErrors: null
				}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
				if (null === current) throw throwOnHydrationMismatch(workInProgress);
				isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
				return null;
			}
			didSuspend = nextProps.children;
			nextProps = nextProps.fallback;
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
				mode: "hidden",
				children: didSuspend
			}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			return mountSuspensePrimaryChildren(workInProgress, didSuspend);
		}
		var prevState = current.memoizedState;
		if (null !== prevState) {
			var dehydrated$96 = prevState.dehydrated;
			if (null !== dehydrated$96) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$96, prevState, renderLanes);
		}
		if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$96 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
			mode: "hidden",
			children: nextProps.children
		}), nextProps.subtreeFlags = prevState.subtreeFlags & 0x47f00000, null !== dehydrated$96 ? showFallback = createWorkInProgress(dehydrated$96, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = CacheContext._currentValue, didSuspend = didSuspend.parent !== prevState ? {
			parent: prevState,
			pool: prevState
		} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
			baseLanes: showFallback.baseLanes | renderLanes,
			cachePool: didSuspend
		}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
		pushPrimaryTreeSuspenseHandler(workInProgress);
		renderLanes = current.child;
		current = renderLanes.sibling;
		renderLanes = createWorkInProgress(renderLanes, {
			mode: "visible",
			children: nextProps.children
		});
		renderLanes.return = workInProgress;
		renderLanes.sibling = null;
		null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
		workInProgress.child = renderLanes;
		workInProgress.memoizedState = null;
		return renderLanes;
	}
	function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
		primaryChildren = mountWorkInProgressOffscreenFiber({
			mode: "visible",
			children: primaryChildren
		}, workInProgress.mode);
		primaryChildren.return = workInProgress;
		return workInProgress.child = primaryChildren;
	}
	function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
		offscreenProps = createFiberImplClass(22, offscreenProps, null, mode);
		offscreenProps.lanes = 0;
		return offscreenProps;
	}
	function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
		reconcileChildFibers(workInProgress, current.child, null, renderLanes);
		current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
		current.flags |= 2;
		workInProgress.memoizedState = null;
		return current;
	}
	function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
		if (didSuspend) {
			if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
			reuseSuspenseHandlerOnStack();
			suspenseInstance = nextProps.fallback;
			suspenseState = workInProgress.mode;
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: nextProps.children
			}, suspenseState);
			suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
			suspenseInstance.flags |= 2;
			nextProps.return = workInProgress;
			suspenseInstance.return = workInProgress;
			nextProps.sibling = suspenseInstance;
			workInProgress.child = nextProps;
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			nextProps = workInProgress.child;
			nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
			nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
			workInProgress.memoizedState = SUSPENDED_MARKER;
			return bailoutOffscreenComponent(null, nextProps);
		}
		pushPrimaryTreeSuspenseHandler(workInProgress);
		if (isSuspenseInstanceFallback(suspenseInstance)) {
			didPrimaryChildrenDefer = suspenseInstance.nextSibling && suspenseInstance.nextSibling.dataset;
			if (didPrimaryChildrenDefer) var digest = didPrimaryChildrenDefer.dgst;
			didPrimaryChildrenDefer = digest;
			"" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			}));
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
		didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
		if (didReceiveUpdate || didPrimaryChildrenDefer) {
			if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didPrimaryChildrenDefer = workInProgressRoot;
			if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
			isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
			return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
		}
		if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
		current = suspenseState.treeContext;
		nextHydratableInstance = getNextHydratable(suspenseInstance.nextSibling);
		hydrationParentFiber = workInProgress;
		isHydrating = !0;
		hydrationErrors = null;
		rootOrSingletonContext = !1;
		null !== current && restoreSuspendedTreeContext(workInProgress, current);
		workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
		workInProgress.flags |= 0x8001000;
		return workInProgress;
	}
	function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
		fiber.lanes |= renderLanes;
		var alternate = fiber.alternate;
		null !== alternate && (alternate.lanes |= renderLanes);
		scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
	}
	function findLastContentRow(firstChild) {
		for (var lastContentRow = null; null !== firstChild;) {
			var currentRow = firstChild.alternate;
			null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
			firstChild = firstChild.sibling;
		}
		return lastContentRow;
	}
	function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
		var renderState = workInProgress.memoizedState;
		null === renderState ? workInProgress.memoizedState = {
			isBackwards,
			rendering: null,
			renderingStartTime: 0,
			last: lastContentRow,
			tail,
			tailMode,
			treeForkCount
		} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
	}
	function reverseChildren(fiber) {
		var row = fiber.child;
		for (fiber.child = null; null !== row;) {
			var nextRow = row.sibling;
			row.sibling = fiber.child;
			fiber.child = row;
			row = nextRow;
		}
	}
	function updateSuspenseListComponent(current, workInProgress, renderLanes) {
		var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
		nextProps = nextProps.children;
		var suspenseContext = suspenseStackCursor.current;
		if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
		var shouldForceFallback = 0 !== (suspenseContext & 2);
		shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
		pushSuspenseListContext(workInProgress, suspenseContext);
		"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
		nextProps = isHydrating ? treeForkCount : 0;
		if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
			if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
			else if (null !== current.child) {
				current.child.return = current;
				current = current.child;
				continue;
			}
			if (current === workInProgress) break a;
			for (; null === current.sibling;) {
				if (null === current.return || current.return === workInProgress) break a;
				current = current.return;
			}
			current.sibling.return = current.return;
			current = current.sibling;
		}
		switch (revealOrder) {
			case "backwards":
				renderLanes = findLastContentRow(workInProgress.child);
				null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
				initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
				break;
			case "unstable_legacy-backwards":
				renderLanes = null;
				revealOrder = workInProgress.child;
				for (workInProgress.child = null; null !== revealOrder;) {
					current = revealOrder.alternate;
					if (null !== current && null === findFirstSuspended(current)) {
						workInProgress.child = revealOrder;
						break;
					}
					current = revealOrder.sibling;
					revealOrder.sibling = renderLanes;
					renderLanes = revealOrder;
					revealOrder = current;
				}
				initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
				break;
			case "together":
				initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
				break;
			case "independent":
				workInProgress.memoizedState = null;
				break;
			default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
		}
		return workInProgress.child;
	}
	function updateContextProvider(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		pushProvider(workInProgress, workInProgress.type, newProps.value);
		reconcileChildren(current, workInProgress, newProps.children, renderLanes);
		return workInProgress.child;
	}
	function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
		null !== current && (workInProgress.dependencies = current.dependencies);
		workInProgressRootSkippedLanes |= workInProgress.lanes;
		if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
			if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
		} else return null;
		if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
		if (null !== workInProgress.child) {
			current = workInProgress.child;
			renderLanes = createWorkInProgress(current, current.pendingProps);
			workInProgress.child = renderLanes;
			for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
			renderLanes.sibling = null;
		}
		return workInProgress.child;
	}
	function checkScheduledUpdateOrContext(current, renderLanes) {
		if (0 !== (current.lanes & renderLanes)) return !0;
		current = current.dependencies;
		return null !== current && checkIfContextChanged(current) ? !0 : !1;
	}
	function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
		switch (workInProgress.tag) {
			case 3:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
				resetHydrationState();
				break;
			case 27:
			case 5:
				pushHostContext(workInProgress);
				break;
			case 4:
				pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
				break;
			case 10:
				pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
				break;
			case 31:
				if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
				break;
			case 13:
				var state$108 = workInProgress.memoizedState;
				if (null !== state$108) {
					if (null !== state$108.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
					state$108 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
					var primaryChildLanes = workInProgress.child.childLanes;
					if (state$108 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
					pushPrimaryTreeSuspenseHandler(workInProgress);
					current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
					return null !== current ? current.sibling : null;
				}
				pushPrimaryTreeSuspenseHandler(workInProgress);
				break;
			case 19:
				if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
				primaryChildLanes = 0 !== (current.flags & 128);
				state$108 = 0 !== (renderLanes & workInProgress.childLanes);
				state$108 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$108 = 0 !== (renderLanes & workInProgress.childLanes));
				if (primaryChildLanes) {
					if (state$108) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					workInProgress.flags |= 128;
				}
				primaryChildLanes = workInProgress.memoizedState;
				null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
				pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
				if (state$108) break;
				else return null;
			case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
		}
		return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
	}
	function beginWork(current, workInProgress, renderLanes) {
		if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
		else {
			if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
			didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
		}
		else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
		workInProgress.lanes = 0;
		switch (workInProgress.tag) {
			case 16:
				a: {
					var props = workInProgress.pendingProps;
					current = resolveLazy(workInProgress.elementType);
					workInProgress.type = current;
					if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
					else {
						if (void 0 !== current && null !== current) {
							var $$typeof = current.$$typeof;
							if ($$typeof === REACT_FORWARD_REF_TYPE) {
								workInProgress.tag = 11;
								workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_MEMO_TYPE) {
								workInProgress.tag = 14;
								workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
								break a;
							} else if ($$typeof === REACT_CONTEXT_TYPE) {
								workInProgress.tag = 10;
								workInProgress.type = current;
								workInProgress = updateContextProvider(null, workInProgress, renderLanes);
								break a;
							}
						}
						workInProgress = getComponentNameFromType(current) || current;
						throw Error(formatProdErrorMessage(306, workInProgress, ""));
					}
				}
				return workInProgress;
			case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
			case 3:
				a: {
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					if (null === current) throw Error(formatProdErrorMessage(387));
					props = workInProgress.pendingProps;
					var prevState = workInProgress.memoizedState;
					$$typeof = prevState.element;
					cloneUpdateQueue(current, workInProgress);
					processUpdateQueue(workInProgress, props, null, renderLanes);
					var nextState = workInProgress.memoizedState;
					props = nextState.cache;
					pushProvider(workInProgress, CacheContext, props);
					props !== prevState.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
					suspendIfUpdateReadFromEntangledAsyncAction();
					props = nextState.element;
					if (prevState.isDehydrated) if (prevState = {
						element: props,
						isDehydrated: !1,
						cache: nextState.cache
					}, workInProgress.updateQueue.baseState = prevState, workInProgress.memoizedState = prevState, workInProgress.flags & 256) {
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else if (props !== $$typeof) {
						$$typeof = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
						queueHydrationError($$typeof);
						workInProgress = mountHostRootWithoutHydrating(current, workInProgress, props, renderLanes);
						break a;
					} else {
						current = workInProgress.stateNode.containerInfo;
						switch (current.nodeType) {
							case 9:
								current = current.body;
								break;
							default: current = "HTML" === current.nodeName ? current.ownerDocument.body : current;
						}
						nextHydratableInstance = getNextHydratable(current.firstChild);
						hydrationParentFiber = workInProgress;
						isHydrating = !0;
						hydrationErrors = null;
						rootOrSingletonContext = !0;
						renderLanes = mountChildFibers(workInProgress, null, props, renderLanes);
						for (workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 0x8001000, renderLanes = renderLanes.sibling;
					}
					else {
						resetHydrationState();
						if (props === $$typeof) {
							workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
							break a;
						}
						reconcileChildren(current, workInProgress, props, renderLanes);
					}
					workInProgress = workInProgress.child;
				}
				return workInProgress;
			case 26: return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
			case 27: return pushHostContext(workInProgress), null === current && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, $$typeof = nextHydratableInstance, isSingletonScope(workInProgress.type) ? (previousHydratableOnEnteringScopedSingleton = $$typeof, nextHydratableInstance = getNextHydratable(props.firstChild)) : nextHydratableInstance = $$typeof), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
			case 5:
				if (null === current && isHydrating) {
					if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getNextHydratable(props.firstChild), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
					$$typeof || throwOnHydrationMismatch(workInProgress);
				}
				pushHostContext(workInProgress);
				$$typeof = workInProgress.type;
				prevState = workInProgress.pendingProps;
				nextState = null !== current ? current.memoizedProps : null;
				props = prevState.children;
				shouldSetTextContent($$typeof, prevState) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
				null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), HostTransitionContext._currentValue = $$typeof);
				markRef(current, workInProgress);
				reconcileChildren(current, workInProgress, props, renderLanes);
				return workInProgress.child;
			case 6:
				if (null === current && isHydrating) {
					if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
					current || throwOnHydrationMismatch(workInProgress);
				}
				return null;
			case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
			case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 10: return updateContextProvider(current, workInProgress, renderLanes);
			case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
			case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
			case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
			case 31: return updateActivityComponent(current, workInProgress, renderLanes);
			case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
			case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, prevState = createCache(), $$typeof.pooledCache = prevState, prevState.refCount++, null !== prevState && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = prevState), workInProgress.memoizedState = {
				parent: props,
				cache: $$typeof
			}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, prevState = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
				parent: props,
				cache: props
			}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = prevState.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
			case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
			case 29: throw workInProgress.pendingProps;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function markUpdate(workInProgress) {
		workInProgress.flags |= 4;
	}
	function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
		var JSCompiler_temp;
		if (JSCompiler_temp = 0 !== (workInProgress.mode & 32)) JSCompiler_temp = null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommit(type, newProps) && (newProps.src !== oldProps.src || newProps.srcSet !== oldProps.srcSet);
		if (JSCompiler_temp) {
			if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes) if (workInProgress.stateNode.complete) workInProgress.flags |= 8192;
			else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
			else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
		} else workInProgress.flags &= -16777217;
	}
	function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
		if ("stylesheet" !== resource.type || 0 !== (resource.state.loading & 4)) workInProgress.flags &= -16777217;
		else if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
		else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
	}
	function scheduleRetryEffect(workInProgress, retryQueue) {
		null !== retryQueue && (workInProgress.flags |= 4);
		workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
	}
	function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
		if (!isHydrating) switch (renderState.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
				null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
				break;
			default:
				hasRenderedATailFallback = renderState.tail;
				for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
				null === tailNode ? renderState.tail = null : tailNode.sibling = null;
		}
	}
	function bubbleProperties(completedWork) {
		var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
		if (didBailout) for (var child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags & 0x47f00000, subtreeFlags |= child$113.flags & 0x47f00000, child$113.return = completedWork, child$113 = child$113.sibling;
		else for (child$113 = completedWork.child; null !== child$113;) newChildLanes |= child$113.lanes | child$113.childLanes, subtreeFlags |= child$113.subtreeFlags, subtreeFlags |= child$113.flags, child$113.return = completedWork, child$113 = child$113.sibling;
		completedWork.subtreeFlags |= subtreeFlags;
		completedWork.childLanes = newChildLanes;
		return didBailout;
	}
	function completeWork(current, workInProgress, renderLanes) {
		var newProps = workInProgress.pendingProps;
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return bubbleProperties(workInProgress), null;
			case 1: return bubbleProperties(workInProgress), null;
			case 3:
				renderLanes = workInProgress.stateNode;
				newProps = null;
				null !== current && (newProps = current.memoizedState.cache);
				workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
				popProvider(CacheContext);
				popHostContainer();
				renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
				if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
				bubbleProperties(workInProgress);
				return null;
			case 26:
				var type = workInProgress.type, nextResource = workInProgress.memoizedState;
				null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (current = current.memoizedProps, current !== newProps && markUpdate(workInProgress), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, current, newProps, renderLanes));
				return null;
			case 27:
				popHostContext(workInProgress);
				renderLanes = rootInstanceStackCursor.current;
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					current = contextStackCursor.current;
					popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes), workInProgress.stateNode = current, markUpdate(workInProgress));
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				return null;
			case 5:
				popHostContext(workInProgress);
				type = workInProgress.type;
				if (null !== current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if (!newProps) {
						if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						bubbleProperties(workInProgress);
						workInProgress.subtreeFlags &= -33554433;
						return null;
					}
					nextResource = contextStackCursor.current;
					if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource);
					else {
						var ownerDocument = getOwnerDocumentFromRootContainer(rootInstanceStackCursor.current);
						switch (nextResource) {
							case 1:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
								break;
							case 2:
								nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
								break;
							default: switch (type) {
								case "svg":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/2000/svg", type);
									break;
								case "math":
									nextResource = ownerDocument.createElementNS("http://www.w3.org/1998/Math/MathML", type);
									break;
								case "script":
									nextResource = ownerDocument.createElement("div");
									nextResource.innerHTML = "<script><\/script>";
									nextResource = nextResource.removeChild(nextResource.firstChild);
									break;
								case "select":
									nextResource = "string" === typeof newProps.is ? ownerDocument.createElement("select", { is: newProps.is }) : ownerDocument.createElement("select");
									newProps.multiple ? nextResource.multiple = !0 : newProps.size && (nextResource.size = newProps.size);
									break;
								default: nextResource = "string" === typeof newProps.is ? ownerDocument.createElement(type, { is: newProps.is }) : ownerDocument.createElement(type);
							}
						}
						nextResource[internalInstanceKey] = workInProgress;
						nextResource[internalPropsKey] = newProps;
						a: for (ownerDocument = workInProgress.child; null !== ownerDocument;) {
							if (5 === ownerDocument.tag || 6 === ownerDocument.tag) nextResource.appendChild(ownerDocument.stateNode);
							else if (4 !== ownerDocument.tag && 27 !== ownerDocument.tag && null !== ownerDocument.child) {
								ownerDocument.child.return = ownerDocument;
								ownerDocument = ownerDocument.child;
								continue;
							}
							if (ownerDocument === workInProgress) break a;
							for (; null === ownerDocument.sibling;) {
								if (null === ownerDocument.return || ownerDocument.return === workInProgress) break a;
								ownerDocument = ownerDocument.return;
							}
							ownerDocument.sibling.return = ownerDocument.return;
							ownerDocument = ownerDocument.sibling;
						}
						workInProgress.stateNode = nextResource;
						a: switch (setInitialProperties(nextResource, type, newProps), type) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								newProps = !!newProps.autoFocus;
								break a;
							case "img":
								newProps = !0;
								break a;
							default: newProps = !1;
						}
						newProps && markUpdate(workInProgress);
					}
				}
				bubbleProperties(workInProgress);
				workInProgress.subtreeFlags &= -33554433;
				preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
				return null;
			case 6:
				if (current && null != workInProgress.stateNode) current.memoizedProps !== newProps && markUpdate(workInProgress);
				else {
					if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
					current = rootInstanceStackCursor.current;
					if (popHydrationState(workInProgress)) {
						current = workInProgress.stateNode;
						renderLanes = workInProgress.memoizedProps;
						newProps = null;
						type = hydrationParentFiber;
						if (null !== type) switch (type.tag) {
							case 27:
							case 5: newProps = type.memoizedProps;
						}
						current[internalInstanceKey] = workInProgress;
						current = current.nodeValue === renderLanes || null !== newProps && !0 === newProps.suppressHydrationWarning || checkForUnmatchedText(current.nodeValue, renderLanes) ? !0 : !1;
						current || throwOnHydrationMismatch(workInProgress, !0);
					} else current = getOwnerDocumentFromRootContainer(current).createTextNode(newProps), current[internalInstanceKey] = workInProgress, workInProgress.stateNode = current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 31:
				renderLanes = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState) {
					newProps = popHydrationState(workInProgress);
					if (null !== renderLanes) {
						if (null === current) {
							if (!newProps) throw Error(formatProdErrorMessage(318));
							current = workInProgress.memoizedState;
							current = null !== current ? current.dehydrated : null;
							if (!current) throw Error(formatProdErrorMessage(557));
							current[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						current = !1;
					} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
					if (!current) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
					if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
				}
				bubbleProperties(workInProgress);
				return null;
			case 13:
				newProps = workInProgress.memoizedState;
				if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
					type = popHydrationState(workInProgress);
					if (null !== newProps && null !== newProps.dehydrated) {
						if (null === current) {
							if (!type) throw Error(formatProdErrorMessage(318));
							type = workInProgress.memoizedState;
							type = null !== type ? type.dehydrated : null;
							if (!type) throw Error(formatProdErrorMessage(317));
							type[internalInstanceKey] = workInProgress;
						} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
						bubbleProperties(workInProgress);
						type = !1;
					} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
					if (!type) {
						if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
						popSuspenseHandler(workInProgress);
						return null;
					}
				}
				popSuspenseHandler(workInProgress);
				if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
				renderLanes = null !== newProps;
				current = null !== current && null !== current.memoizedState;
				renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
				renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
				scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
				bubbleProperties(workInProgress);
				return null;
			case 4: return popHostContainer(), null === current && listenToAllSupportedEvents(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
			case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
			case 19:
				popSuspenseListContext(workInProgress);
				newProps = workInProgress.memoizedState;
				if (null === newProps) return bubbleProperties(workInProgress), null;
				type = 0 !== (workInProgress.flags & 128);
				nextResource = newProps.rendering;
				if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
				else {
					if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
						nextResource = findFirstSuspended(current);
						if (null !== nextResource) {
							workInProgress.flags |= 128;
							cutOffTailIfNeeded(newProps, !1);
							current = nextResource.updateQueue;
							workInProgress.updateQueue = current;
							scheduleRetryEffect(workInProgress, current);
							workInProgress.subtreeFlags = 0;
							current = renderLanes;
							for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
							pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
							isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
							return workInProgress.child;
						}
						current = current.sibling;
					}
					null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
				}
				else {
					if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
						if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
					} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
				}
				if (null !== newProps.tail) {
					current = newProps.tail;
					a: {
						for (renderLanes = current; null !== renderLanes;) {
							if (null !== renderLanes.alternate) {
								renderLanes = !1;
								break a;
							}
							renderLanes = renderLanes.sibling;
						}
						renderLanes = !0;
					}
					newProps.rendering = current;
					newProps.tail = current.sibling;
					newProps.renderingStartTime = now();
					current.sibling = null;
					nextResource = suspenseStackCursor.current;
					nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
					"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
					isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
					return current;
				}
				bubbleProperties(workInProgress);
				return null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
			case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
			case 25: return null;
			case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
		}
		throw Error(formatProdErrorMessage(156, workInProgress.tag));
	}
	function unwindWork(current, workInProgress) {
		popTreeContext(workInProgress);
		switch (workInProgress.tag) {
			case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 26:
			case 27:
			case 5: return popHostContext(workInProgress), null;
			case 31:
				if (null !== workInProgress.memoizedState) {
					popSuspenseHandler(workInProgress);
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 13:
				popSuspenseHandler(workInProgress);
				current = workInProgress.memoizedState;
				if (null !== current && null !== current.dehydrated) {
					if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
					resetHydrationState();
				}
				current = workInProgress.flags;
				return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
			case 4: return popHostContainer(), null;
			case 10: return popProvider(workInProgress.type), null;
			case 22:
			case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
			case 24: return popProvider(CacheContext), null;
			case 25: return null;
			default: return null;
		}
	}
	function unwindInterruptedWork(current, interruptedWork) {
		popTreeContext(interruptedWork);
		switch (interruptedWork.tag) {
			case 3:
				popProvider(CacheContext);
				popHostContainer();
				break;
			case 26:
			case 27:
			case 5:
				popHostContext(interruptedWork);
				break;
			case 4:
				popHostContainer();
				break;
			case 31:
				null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
				break;
			case 13:
				popSuspenseHandler(interruptedWork);
				break;
			case 19:
				popSuspenseListContext(interruptedWork);
				break;
			case 10:
				popProvider(interruptedWork.type);
				break;
			case 22:
			case 23:
				popSuspenseHandler(interruptedWork);
				popHiddenContext();
				null !== current && pop(resumedCache);
				break;
			case 24: popProvider(CacheContext);
		}
	}
	function commitHookEffectListMount(flags, finishedWork) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						lastEffect = void 0;
						var create = updateQueue.create, inst = updateQueue.inst;
						lastEffect = create();
						inst.destroy = lastEffect;
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
		try {
			var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
			if (null !== lastEffect) {
				var firstEffect = lastEffect.next;
				updateQueue = firstEffect;
				do {
					if ((updateQueue.tag & flags) === flags) {
						var inst = updateQueue.inst, destroy = inst.destroy;
						if (void 0 !== destroy) {
							inst.destroy = void 0;
							lastEffect = finishedWork;
							var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
							try {
								destroy_();
							} catch (error) {
								captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
							}
						}
					}
					updateQueue = updateQueue.next;
				} while (updateQueue !== firstEffect);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitClassCallbacks(finishedWork) {
		var updateQueue = finishedWork.updateQueue;
		if (null !== updateQueue) {
			var instance = finishedWork.stateNode;
			try {
				commitCallbacks(updateQueue, instance);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
		instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
		instance.state = current.memoizedState;
		try {
			instance.componentWillUnmount();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyAttachRef(current, nearestMountedAncestor) {
		try {
			var ref = current.ref;
			if (null !== ref) {
				switch (current.tag) {
					case 26:
					case 27:
					case 5:
						var instanceToUse = current.stateNode;
						break;
					case 30:
						var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
						if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
						instanceToUse = instance.ref;
						break;
					case 7:
						if (null === current.stateNode) {
							var fragmentInstance = new FragmentInstance(current);
							traverseVisibleInstancesAndTextInstances(current.child, !1, addFragmentHandleToFiber, fragmentInstance, void 0, void 0);
							current.stateNode = fragmentInstance;
						}
						instanceToUse = current.stateNode;
						break;
					default: instanceToUse = current.stateNode;
				}
				"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
			}
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		}
	}
	function safelyDetachRef(current, nearestMountedAncestor) {
		var ref = current.ref, refCleanup = current.refCleanup;
		if (null !== ref) if ("function" === typeof refCleanup) try {
			refCleanup();
		} catch (error) {
			captureCommitPhaseError(current, nearestMountedAncestor, error);
		} finally {
			current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
		}
		else if ("function" === typeof ref) try {
			ref(null);
		} catch (error$148) {
			captureCommitPhaseError(current, nearestMountedAncestor, error$148);
		}
		else ref.current = null;
	}
	function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
		if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
	}
	function commitFragmentInstanceInsertionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function commitFragmentInstanceDeletionEffects(fiber) {
		for (var parent = fiber.return; null !== parent;) {
			isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
			if (isFragmentInstanceHostBoundary(parent)) break;
			parent = parent.return;
		}
	}
	function isFragmentInstanceHostBoundary(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 27 === fiber.tag;
	}
	function isFragmentInstanceParent(fiber) {
		return fiber && 7 === fiber.tag && null !== fiber.stateNode;
	}
	function commitHostMount(finishedWork) {
		var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
		try {
			a: switch (type) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					props.autoFocus && instance.focus();
					break a;
				case "img": props.src ? instance.src = props.src : props.srcSet && (instance.srcset = props.srcSet);
			}
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function commitHostUpdate(finishedWork, newProps, oldProps) {
		try {
			var domElement = finishedWork.stateNode;
			updateProperties(domElement, finishedWork.type, oldProps, newProps);
			domElement[internalPropsKey] = newProps;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function isHostParent(fiber) {
		return 5 === fiber.tag || 3 === fiber.tag || 26 === fiber.tag || 27 === fiber.tag && isSingletonScope(fiber.type) || 4 === fiber.tag;
	}
	function getHostSibling(fiber) {
		a: for (;;) {
			for (; null === fiber.sibling;) {
				if (null === fiber.return || isHostParent(fiber.return)) return null;
				fiber = fiber.return;
			}
			fiber.sibling.return = fiber.return;
			for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
				if (27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
				if (fiber.flags & 2) continue a;
				if (null === fiber.child || 4 === fiber.tag) continue a;
				else fiber.child.return = fiber, fiber = fiber.child;
			}
			if (!(fiber.flags & 2)) return fiber.stateNode;
		}
	}
	function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? (9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent).insertBefore(tag, before) : (before = 9 === parent.nodeType ? parent.body : "HTML" === parent.nodeName ? parent.ownerDocument.body : parent, before.appendChild(tag), parent = parent._reactRootContainer, null !== parent && void 0 !== parent || null !== before.onclick || (before.onclick = noop$1)), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
		var tag = node.tag;
		if (5 === tag || 6 === tag) tag = node.stateNode, before ? parent.insertBefore(tag, before) : parent.appendChild(tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
		else if (4 !== tag && (27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
	}
	function commitHostSingletonAcquisition(finishedWork) {
		var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
		try {
			for (var type = finishedWork.type, attributes = singleton.attributes; attributes.length;) singleton.removeAttributeNode(attributes[0]);
			setInitialProperties(singleton, type, props);
			singleton[internalInstanceKey] = finishedWork;
			singleton[internalPropsKey] = props;
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	var shouldStartViewTransition = !1, appearingViewTransitions = null;
	function trackEnterViewTransitions(placement) {
		if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
	}
	var viewTransitionCancelableChildren = null;
	function pushViewTransitionCancelableScope() {
		var prevChildren = viewTransitionCancelableChildren;
		viewTransitionCancelableChildren = null;
		return prevChildren;
	}
	var viewTransitionHostInstanceIdx = 0;
	function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		viewTransitionHostInstanceIdx = 0;
		return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
	}
	function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== collectMeasurements) {
					var measurement = measureInstance(instance);
					collectMeasurements.push(measurement);
					measurement.view && (inViewport = !0);
				} else inViewport || measureInstance(instance).view && (inViewport = !0);
				shouldStartViewTransition = !0;
				applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
		for (; null !== child;) {
			if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
			else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
			child = child.sibling;
		}
	}
	function commitAppearingPairViewTransitions(placement) {
		if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
			if (22 !== placement.tag || null === placement.memoizedState) {
				if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
					var props = placement.memoizedProps;
					if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
					var name = props.name;
					props = getViewTransitionClassName(props.default, props.share);
					"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
				}
			}
			placement = placement.sibling;
		}
	}
	function commitEnterViewTransitions(placement, gesture) {
		if (30 === placement.tag) {
			var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
			"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
		} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
		else commitAppearingPairViewTransitions(placement);
	}
	function commitDeletedPairViewTransitions(deletion) {
		if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
			var pairs = appearingViewTransitions;
			if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
				if (22 !== deletion.tag || null === deletion.memoizedState) {
					if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
						var props = deletion.memoizedProps, name = props.name;
						if (null != name && "auto" !== name) {
							var pair = pairs.get(name);
							if (void 0 !== pair) {
								var className = getViewTransitionClassName(props.default, props.share);
								"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
								pairs.delete(name);
								if (0 === pairs.size) break;
							}
						}
					}
					commitDeletedPairViewTransitions(deletion);
				}
				deletion = deletion.sibling;
			}
		}
	}
	function commitExitViewTransitions(deletion) {
		if (30 === deletion.tag) {
			var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
			"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
			null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
		else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
	}
	function commitNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
				props = getViewTransitionClassName(props.default, props.update);
				changedParent.flags &= -5;
				"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
			} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
			changedParent = changedParent.sibling;
		}
	}
	function restorePairedViewTransitions(parent) {
		if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
			if (22 !== parent.tag || null === parent.memoizedState) {
				if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
					var instance = parent.stateNode;
					null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
				}
				restorePairedViewTransitions(parent);
			}
			parent = parent.sibling;
		}
	}
	function restoreEnterOrExitViewTransitions(fiber) {
		if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
		else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
		else restorePairedViewTransitions(fiber);
	}
	function restoreNestedViewTransitions(changedParent) {
		for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
	}
	function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
		for (var inViewport = !1; null !== child;) {
			if (5 === child.tag) {
				var instance = child.stateNode;
				if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
					var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
					if (previousMeasurement.view || nextMeasurement.view) inViewport = !0;
					var JSCompiler_temp;
					if (JSCompiler_temp = 0 === (parentViewTransition.flags & 4)) if (nextMeasurement.clip) JSCompiler_temp = !0;
					else {
						JSCompiler_temp = previousMeasurement.rect;
						var newRect = nextMeasurement.rect;
						JSCompiler_temp = JSCompiler_temp.y !== newRect.y || JSCompiler_temp.x !== newRect.x || JSCompiler_temp.height !== newRect.height || JSCompiler_temp.width !== newRect.width;
					}
					JSCompiler_temp && (parentViewTransition.flags |= 4);
					nextMeasurement.abs ? nextMeasurement = !previousMeasurement.abs : (previousMeasurement = previousMeasurement.rect, nextMeasurement = nextMeasurement.rect, nextMeasurement = previousMeasurement.height !== nextMeasurement.height || previousMeasurement.width !== nextMeasurement.width);
					nextMeasurement && (parentViewTransition.flags |= 32);
				} else parentViewTransition.flags |= 32;
				0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
				inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
				viewTransitionHostInstanceIdx++;
			} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
			child = child.sibling;
		}
		return inViewport;
	}
	function measureNestedViewTransitions(changedParent, gesture) {
		for (changedParent = changedParent.child; null !== changedParent;) {
			if (30 === changedParent.tag) {
				var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
				if (gesture) {
					state = state.clones;
					var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
				} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
				state = changedParent;
				var child = changedParent.child;
				viewTransitionHostInstanceIdx = 0;
				name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
				0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
			} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
			changedParent = changedParent.sibling;
		}
	}
	var offscreenSubtreeIsHidden = !1, offscreenSubtreeWasHidden = !1, offscreenDirectParentIsHidden = !1, needsFormReset = !1, PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set, nextEffect = null, viewTransitionContextChanged = !1, inUpdateViewTransition = !1, rootViewTransitionAffected = !1, rootViewTransitionNameCanceled = !1;
	function commitBeforeMutationEffects(root, firstChild, committedLanes) {
		root = root.containerInfo;
		eventsEnabled = _enabled;
		root = getActiveElementDeep(root);
		if (hasSelectionCapabilities(root)) {
			if ("selectionStart" in root) var JSCompiler_temp = {
				start: root.selectionStart,
				end: root.selectionEnd
			};
			else a: {
				JSCompiler_temp = (JSCompiler_temp = root.ownerDocument) && JSCompiler_temp.defaultView || window;
				var selection = JSCompiler_temp.getSelection && JSCompiler_temp.getSelection();
				if (selection && 0 !== selection.rangeCount) {
					JSCompiler_temp = selection.anchorNode;
					var anchorOffset = selection.anchorOffset, focusNode = selection.focusNode;
					selection = selection.focusOffset;
					try {
						JSCompiler_temp.nodeType, focusNode.nodeType;
					} catch (e$21) {
						JSCompiler_temp = null;
						break a;
					}
					var length = 0, start = -1, end = -1, indexWithinAnchor = 0, indexWithinFocus = 0, node = root, parentNode = null;
					b: for (;;) {
						for (var next;;) {
							node !== JSCompiler_temp || 0 !== anchorOffset && 3 !== node.nodeType || (start = length + anchorOffset);
							node !== focusNode || 0 !== selection && 3 !== node.nodeType || (end = length + selection);
							3 === node.nodeType && (length += node.nodeValue.length);
							if (null === (next = node.firstChild)) break;
							parentNode = node;
							node = next;
						}
						for (;;) {
							if (node === root) break b;
							parentNode === JSCompiler_temp && ++indexWithinAnchor === anchorOffset && (start = length);
							parentNode === focusNode && ++indexWithinFocus === selection && (end = length);
							if (null !== (next = node.nextSibling)) break;
							node = parentNode;
							parentNode = node.parentNode;
						}
						node = next;
					}
					JSCompiler_temp = -1 === start || -1 === end ? null : {
						start,
						end
					};
				} else JSCompiler_temp = null;
			}
			JSCompiler_temp = JSCompiler_temp || {
				start: 0,
				end: 0
			};
		} else JSCompiler_temp = null;
		selectionInformation = {
			focusedElem: root,
			selectionRange: JSCompiler_temp
		};
		_enabled = !1;
		committedLanes = (committedLanes & 335544064) === committedLanes;
		nextEffect = firstChild;
		for (firstChild = committedLanes ? 9270 : 1024; null !== nextEffect;) {
			root = nextEffect;
			if (committedLanes && (JSCompiler_temp = root.deletions, null !== JSCompiler_temp)) for (anchorOffset = 0; anchorOffset < JSCompiler_temp.length; anchorOffset++) committedLanes && commitExitViewTransitions(JSCompiler_temp[anchorOffset]);
			if (null === root.alternate && 0 !== (root.flags & 2)) committedLanes && trackEnterViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes);
			else {
				if (22 === root.tag) {
					if (JSCompiler_temp = root.alternate, null !== root.memoizedState) {
						null !== JSCompiler_temp && null === JSCompiler_temp.memoizedState && committedLanes && commitExitViewTransitions(JSCompiler_temp);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					} else if (null !== JSCompiler_temp && null !== JSCompiler_temp.memoizedState) {
						committedLanes && trackEnterViewTransitions(root);
						commitBeforeMutationEffects_complete(committedLanes);
						continue;
					}
				}
				JSCompiler_temp = root.child;
				0 !== (root.subtreeFlags & firstChild) && null !== JSCompiler_temp ? (JSCompiler_temp.return = root, nextEffect = JSCompiler_temp) : (committedLanes && commitNestedViewTransitions(root), commitBeforeMutationEffects_complete(committedLanes));
			}
		}
		appearingViewTransitions = null;
	}
	function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (0 !== (flags & 1024) && null !== current) {
						isViewTransitionEligible = void 0;
						flags = current.memoizedProps;
						current = current.memoizedState;
						var instance = fiber.stateNode;
						try {
							var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
							isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
							instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
						} catch (error) {
							captureCommitPhaseError(fiber, fiber.return, error);
						}
					}
					break;
				case 3:
					if (0 !== (flags & 1024)) {
						if (current = fiber.stateNode.containerInfo, isViewTransitionEligible = current.nodeType, 9 === isViewTransitionEligible) clearContainerSparingly(current);
						else if (1 === isViewTransitionEligible) switch (current.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								clearContainerSparingly(current);
								break;
							default: current.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
					break;
				default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
			}
			current = fiber.sibling;
			if (null !== current) {
				current.return = fiber.return;
				nextEffect = current;
				break;
			}
			nextEffect = fiber.return;
		}
	}
	function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitHookEffectListMount(5, finishedWork);
				break;
			case 1:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
					finishedRoot.componentDidMount();
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				else {
					var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
					current = current.memoizedState;
					try {
						finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
					} catch (error$146) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error$146);
					}
				}
				flags & 64 && commitClassCallbacks(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				if (flags & 64 && (finishedRoot = finishedWork.updateQueue, null !== finishedRoot)) {
					current = null;
					if (null !== finishedWork.child) switch (finishedWork.child.tag) {
						case 27:
						case 5:
							current = finishedWork.child.stateNode;
							break;
						case 1: current = finishedWork.child.stateNode;
					}
					try {
						commitCallbacks(finishedRoot, current);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 27: null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
			case 26:
			case 5:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				null === current && flags & 4 && commitHostMount(finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 12:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				break;
			case 31:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
				break;
			case 13:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
				flags & 64 && (finishedRoot = finishedWork.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(finishedRoot, finishedWork))));
				break;
			case 22:
				flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
				if (!flags) {
					var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
					current = offscreenSubtreeIsHidden;
					prevProps = offscreenSubtreeWasHidden;
					offscreenSubtreeIsHidden = flags;
					(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = 2, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					offscreenSubtreeIsHidden = current;
					offscreenSubtreeWasHidden = prevProps;
				}
				break;
			case 30:
				recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
				flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				break;
			case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
			default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
		}
	}
	function hideOrUnhideAllChildren(parentFiber, isHidden) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
	}
	function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
		switch (fiber.tag) {
			case 5:
			case 26:
				try {
					var instance = fiber.stateNode;
					if (isHidden) {
						var style = instance.style;
						"function" === typeof style.setProperty ? style.setProperty("display", "none", "important") : style.display = "none";
					} else {
						var instance$jscomp$0 = fiber.stateNode, styleProp = fiber.memoizedProps.style, display = void 0 !== styleProp && null !== styleProp && styleProp.hasOwnProperty("display") ? styleProp.display : null;
						instance$jscomp$0.style.display = null == display || "boolean" === typeof display ? "" : ("" + display).trim();
					}
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				hideOrUnhideNearestPortals(fiber, isHidden);
				break;
			case 6:
				try {
					fiber.stateNode.nodeValue = isHidden ? "" : fiber.memoizedProps, viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 18:
				try {
					var instance$jscomp$1 = fiber.stateNode;
					isHidden ? hideOrUnhideDehydratedBoundary(instance$jscomp$1, !0) : hideOrUnhideDehydratedBoundary(fiber.stateNode, !1);
				} catch (error) {
					captureCommitPhaseError(fiber, fiber.return, error);
				}
				break;
			case 22:
			case 23:
				null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
				break;
			default: hideOrUnhideAllChildren(fiber, isHidden);
		}
	}
	function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
		if (parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			a: {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break a;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break a;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function detachFiberAfterEffects(fiber) {
		var alternate = fiber.alternate;
		null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
		fiber.child = null;
		fiber.deletions = null;
		fiber.sibling = null;
		5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
		fiber.stateNode = null;
		fiber.return = null;
		fiber.dependencies = null;
		fiber.memoizedProps = null;
		fiber.memoizedState = null;
		fiber.pendingProps = null;
		fiber.stateNode = null;
		fiber.updateQueue = null;
	}
	var hostParent = null, hostParentIsContainer = !1;
	function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
		for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
	}
	function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
		if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
			injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
		} catch (err) {}
		switch (deletedFiber.tag) {
			case 26:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				deletedFiber.memoizedState ? deletedFiber.memoizedState.count-- : deletedFiber.stateNode && !offscreenSubtreeWasHidden && (deletedFiber = deletedFiber.stateNode, deletedFiber.parentNode.removeChild(deletedFiber));
				break;
			case 27:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				commitFragmentInstanceDeletionEffects(deletedFiber);
				var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
				isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
			case 6:
				6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = null;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				if (null !== hostParent) if (hostParentIsContainer) try {
					(9 === hostParent.nodeType ? hostParent.body : "HTML" === hostParent.nodeName ? hostParent.ownerDocument.body : hostParent).removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				else try {
					hostParent.removeChild(deletedFiber.stateNode), viewTransitionMutationContext = !0;
				} catch (error) {
					captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
				}
				break;
			case 18:
				null !== hostParent && (hostParentIsContainer ? (finishedRoot = hostParent, clearHydrationBoundary(9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, deletedFiber.stateNode), retryIfBlockedOn(finishedRoot)) : clearHydrationBoundary(hostParent, deletedFiber.stateNode));
				break;
			case 4:
				prevHostParent = hostParent;
				prevHostParentIsContainer = hostParentIsContainer;
				hostParent = deletedFiber.stateNode.containerInfo;
				hostParentIsContainer = !0;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				hostParent = prevHostParent;
				hostParentIsContainer = prevHostParentIsContainer;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
				offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 1:
				offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 21:
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 22:
				offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				offscreenSubtreeWasHidden = prevHostParent;
				break;
			case 30:
				safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			case 7:
				offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
				recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
				break;
			default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
		}
	}
	function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
			finishedRoot = finishedRoot.dehydrated;
			try {
				retryIfBlockedOn(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
	}
	function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
		if (null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
			retryIfBlockedOn(finishedRoot);
		} catch (error) {
			captureCommitPhaseError(finishedWork, finishedWork.return, error);
		}
	}
	function getRetryCache(finishedWork) {
		switch (finishedWork.tag) {
			case 31:
			case 13:
			case 19:
				var retryCache = finishedWork.stateNode;
				null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
				return retryCache;
			case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
			default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
		}
	}
	function attachSuspenseRetryListeners(finishedWork, wakeables) {
		var retryCache = getRetryCache(finishedWork);
		wakeables.forEach(function(wakeable) {
			if (!retryCache.has(wakeable)) {
				retryCache.add(wakeable);
				var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
				wakeable.then(retry, retry);
			}
		});
	}
	function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
		var deletions = parentFiber.deletions;
		if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
			var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber, parent = returnFiber;
			a: for (; null !== parent;) {
				switch (parent.tag) {
					case 27:
						if (isSingletonScope(parent.type)) {
							hostParent = parent.stateNode;
							hostParentIsContainer = !1;
							break a;
						}
						break;
					case 5:
						hostParent = parent.stateNode;
						hostParentIsContainer = !1;
						break a;
					case 3:
					case 4:
						hostParent = parent.stateNode.containerInfo;
						hostParentIsContainer = !0;
						break a;
				}
				parent = parent.return;
			}
			if (null === hostParent) throw Error(formatProdErrorMessage(160));
			commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
			hostParent = null;
			hostParentIsContainer = !1;
			root = childToDelete.alternate;
			null !== root && (root.return = null);
			childToDelete.return = null;
		}
		if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
	}
	var currentHoistableRoot = null;
	function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
		var current = finishedWork.alternate, flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
					var _eventPayloads$ii2 = current[ii];
					_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
				}
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
				break;
			case 1:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (lanes = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === lanes ? root : lanes.concat(root))));
				break;
			case 26:
				ii = currentHoistableRoot;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (flags & 4) if (flags = null !== current ? current.memoizedState : null, lanes = finishedWork.memoizedState, null === current) if (null === lanes) if (null === finishedWork.stateNode) if (offscreenSubtreeIsHidden) finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
				else {
					a: {
						root = finishedWork.type;
						lanes = finishedWork.memoizedProps;
						flags = ii.ownerDocument || ii;
						b: switch (root) {
							case "title":
								current = flags.getElementsByTagName("title")[0];
								if (!current || current[internalHoistableMarker] || current[internalInstanceKey] || "http://www.w3.org/2000/svg" === current.namespaceURI || current.hasAttribute("itemprop")) current = flags.createElement(root), flags.head.insertBefore(current, flags.querySelector("head > title"));
								setInitialProperties(current, root, lanes);
								current[internalInstanceKey] = finishedWork;
								markNodeAsHoistable(current);
								root = current;
								break a;
							case "link":
								if (ii = getHydratableHoistableCache("link", "href", flags).get(root + (lanes.href || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("href") === (null == lanes.href || "" === lanes.href ? null : lanes.href) && current.getAttribute("rel") === (null == lanes.rel ? null : lanes.rel) && current.getAttribute("title") === (null == lanes.title ? null : lanes.title) && current.getAttribute("crossorigin") === (null == lanes.crossOrigin ? null : lanes.crossOrigin)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							case "meta":
								if (ii = getHydratableHoistableCache("meta", "content", flags).get(root + (lanes.content || ""))) {
									for (_eventPayloads$ii2 = 0; _eventPayloads$ii2 < ii.length; _eventPayloads$ii2++) if (current = ii[_eventPayloads$ii2], current.getAttribute("content") === (null == lanes.content ? null : "" + lanes.content) && current.getAttribute("name") === (null == lanes.name ? null : lanes.name) && current.getAttribute("property") === (null == lanes.property ? null : lanes.property) && current.getAttribute("http-equiv") === (null == lanes.httpEquiv ? null : lanes.httpEquiv) && current.getAttribute("charset") === (null == lanes.charSet ? null : lanes.charSet)) {
										ii.splice(_eventPayloads$ii2, 1);
										break b;
									}
								}
								current = flags.createElement(root);
								setInitialProperties(current, root, lanes);
								flags.head.appendChild(current);
								break;
							default: throw Error(formatProdErrorMessage(468, root));
						}
						current[internalInstanceKey] = finishedWork;
						markNodeAsHoistable(current);
						root = current;
					}
					finishedWork.stateNode = root;
				}
				else offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode);
				else finishedWork.stateNode = acquireResource(ii, lanes, finishedWork.memoizedProps);
				else flags !== lanes ? (null === flags ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || root.parentNode.removeChild(root)) : flags.count--, null === lanes ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, lanes, finishedWork.memoizedProps)) : null === lanes && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 27:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
				break;
			case 5:
				ii = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = !1;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenDirectParentIsHidden = ii;
				commitReconciliationEffects(finishedWork);
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				if (finishedWork.flags & 32) {
					root = finishedWork.stateNode;
					try {
						setTextContent(root, ""), viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
				flags & 1024 && (needsFormReset = !0);
				break;
			case 6:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				if (flags & 4) {
					if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
					root = finishedWork.memoizedProps;
					lanes = finishedWork.stateNode;
					try {
						lanes.nodeValue = root, viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				}
				break;
			case 3:
				viewTransitionMutationContext = !1;
				tagCaches = null;
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(root.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				currentHoistableRoot = ii;
				commitReconciliationEffects(finishedWork);
				if (flags & 4 && null !== current && current.memoizedState.isDehydrated) try {
					retryIfBlockedOn(root.containerInfo);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
				viewTransitionMutationContext = !1;
				break;
			case 4:
				flags = offscreenDirectParentIsHidden;
				offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
				current = pushMutationContext();
				ii = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				currentHoistableRoot = ii;
				viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
				viewTransitionMutationContext = current;
				offscreenDirectParentIsHidden = flags;
				break;
			case 12:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				break;
			case 31:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 13:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 22:
				ii = null !== finishedWork.memoizedState;
				_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
				var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$166 = offscreenDirectParentIsHidden;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166 || ii;
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
				offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$166;
				offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
				commitReconciliationEffects(finishedWork);
				flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = _eventPayloads$ii2 || offscreenSubtreeWasHidden, lanes = offscreenSubtreeIsHidden, current = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = root, recursivelyTraverseDisappearLayoutEffects(finishedWork, 2), offscreenSubtreeIsHidden = lanes, offscreenSubtreeWasHidden = current), !ii && offscreenDirectParentIsHidden || hideOrUnhideAllChildren(finishedWork, ii));
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (lanes = root.retryQueue, null !== lanes && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, lanes))));
				break;
			case 19:
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
				break;
			case 30:
				flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
				flags = pushMutationContext();
				ii = inUpdateViewTransition;
				_eventPayloads$ii2 = (lanes & 335544064) === lanes;
				prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
				inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
				recursivelyTraverseMutationEffects(root, finishedWork, lanes);
				commitReconciliationEffects(finishedWork);
				_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
				inUpdateViewTransition = ii;
				viewTransitionMutationContext = flags;
				break;
			case 21: break;
			case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && (current.stateNode._fragmentFiber = finishedWork);
			default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
		}
	}
	function commitReconciliationEffects(finishedWork) {
		var flags = finishedWork.flags;
		if (flags & 2) {
			try {
				for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
					if (isHostParent(parentFiber)) {
						hostParentFiber = parentFiber;
						break;
					}
					parentFiber = parentFiber.return;
				}
				parentFiber = null;
				for (var parent = finishedWork.return; null !== parent;) {
					if (isFragmentInstanceParent(parent)) {
						var fragmentInstance = parent.stateNode;
						null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
					}
					if (isFragmentInstanceHostBoundary(parent)) break;
					parent = parent.return;
				}
				var JSCompiler_inline_result = parentFiber;
				if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
				switch (hostParentFiber.tag) {
					case 27:
						var parent$jscomp$0 = hostParentFiber.stateNode;
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
						break;
					case 5:
						var parent$149 = hostParentFiber.stateNode;
						hostParentFiber.flags & 32 && (setTextContent(parent$149, ""), hostParentFiber.flags &= -33);
						insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$149, JSCompiler_inline_result);
						break;
					case 3:
					case 4:
						var parent$151 = hostParentFiber.stateNode.containerInfo;
						insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$151, JSCompiler_inline_result);
						break;
					default: throw Error(formatProdErrorMessage(161));
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
			finishedWork.flags &= -3;
		}
		flags & 4096 && (finishedWork.flags &= -4097);
	}
	function recursivelyResetForms(parentFiber) {
		if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var fiber = parentFiber;
			recursivelyResetForms(fiber);
			5 === fiber.tag && fiber.flags & 1024 && (fiber = fiber.stateNode, _enabled = !0, fiber.reset(), _enabled = !1);
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
		else measureNestedViewTransitions(parentFiber, !1);
	}
	function commitAfterMutationEffectsOnFiber(finishedWork, root) {
		var current = finishedWork.alternate;
		if (null === current) commitEnterViewTransitions(finishedWork, !1);
		else switch (finishedWork.tag) {
			case 3:
				rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
				pushViewTransitionCancelableScope();
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
					finishedWork = viewTransitionCancelableChildren;
					if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) {
						current = finishedWork[i];
						var oldName = finishedWork[i + 1];
						restoreViewTransitionName(current, finishedWork[i + 2]);
						current = current.ownerDocument.documentElement;
						null !== current && current.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + oldName + ")"
						});
					}
					finishedWork = root.containerInfo;
					finishedWork = 9 === finishedWork.nodeType ? finishedWork.documentElement : finishedWork.ownerDocument.documentElement;
					null !== finishedWork && "" === finishedWork.style.viewTransitionName && (finishedWork.style.viewTransitionName = "none", finishedWork.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), finishedWork.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					}));
					rootViewTransitionNameCanceled = !0;
				}
				viewTransitionCancelableChildren = null;
				break;
			case 5:
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				break;
			case 4:
				i = viewTransitionContextChanged;
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (rootViewTransitionAffected = !0);
				viewTransitionContextChanged = i;
				break;
			case 22:
				null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
				break;
			case 30:
				i = viewTransitionContextChanged;
				oldName = pushViewTransitionCancelableScope();
				viewTransitionContextChanged = !1;
				recursivelyTraverseAfterMutationEffects(root, finishedWork);
				viewTransitionContextChanged && (finishedWork.flags |= 4);
				var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
				root = getViewTransitionName(props, state);
				state = getViewTransitionName(current.memoizedProps, state);
				var className = getViewTransitionClassName(props.default, props.update);
				"none" === className ? root = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, root = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
				0 !== (finishedWork.flags & 4) && root ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = oldName) : null !== oldName && (oldName.push.apply(oldName, viewTransitionCancelableChildren), viewTransitionCancelableChildren = oldName);
				viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
				break;
			default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
		}
	}
	function recursivelyTraverseLayoutEffects(root, parentFiber) {
		if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
	}
	function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 1:
					safelyDetachRef(finishedWork, finishedWork.return);
					var instance = finishedWork.stateNode;
					"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
				case 5:
					safelyDetachRef(finishedWork, finishedWork.return);
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 6:
					commitFragmentInstanceDeletionEffects(finishedWork);
					break;
				case 26:
					safelyDetachRef(finishedWork, finishedWork.return);
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || instance.parentNode.removeChild(instance);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 30:
					safelyDetachRef(finishedWork, finishedWork.return);
					recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
					break;
				case 7: safelyDetachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
		layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					commitHookEffectListMount(4, finishedWork);
					break;
				case 1:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					current = finishedWork;
					finishedRoot = current.stateNode;
					if ("function" === typeof finishedRoot.componentDidMount) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(current, current.return, error);
					}
					current = finishedWork;
					finishedRoot = current.updateQueue;
					if (null !== finishedRoot) {
						var instance = current.stateNode;
						try {
							var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
							if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
					}
					includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 27: 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
				case 5:
					5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 6:
					commitFragmentInstanceInsertionEffects(finishedWork);
					break;
				case 26:
					instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance);
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					break;
				case 31:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 22:
					null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 30:
					recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
					safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitOffscreenPassiveMountEffects(current, finishedWork) {
		var previousCache = null;
		null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
		current = null;
		null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
		current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
	}
	function commitCachePassiveMountEffect(current, finishedWork) {
		current = null;
		null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
		finishedWork = finishedWork.memoizedState.cache;
		finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
	}
	function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
		else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
	}
	function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
		var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
		isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
		var flags = finishedWork.flags;
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitHookEffectListMount(9, finishedWork);
				break;
			case 1:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 3:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				isViewTransitionEligible && rootViewTransitionNameCanceled && (finishedRoot = finishedRoot.containerInfo, finishedRoot = 9 === finishedRoot.nodeType ? finishedRoot.body : "HTML" === finishedRoot.nodeName ? finishedRoot.ownerDocument.body : finishedRoot, "root" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""), finishedRoot = finishedRoot.ownerDocument.documentElement, null !== finishedRoot && "none" === finishedRoot.style.viewTransitionName && (finishedRoot.style.viewTransitionName = ""));
				flags & 2048 && (flags = null, null !== finishedWork.alternate && (flags = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== flags && (finishedWork.refCount++, null != flags && releaseCache(flags)));
				break;
			case 12:
				if (flags & 2048) {
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags = finishedWork.stateNode;
					try {
						var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
						"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", flags.passiveEffectDuration, -0);
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
				} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 31:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 13:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			case 23: break;
			case 22:
				_finishedWork$memoize2 = finishedWork.stateNode;
				id = finishedWork.alternate;
				null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256))));
				flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
				break;
			case 24:
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
				break;
			case 30:
				isViewTransitionEligible && (flags = finishedWork.alternate, null !== flags && (restoreViewTransitionOnHostInstances(flags.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
				recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
				break;
			default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
		}
	}
	function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
		includeWorkInProgressEffects = includeWorkInProgressEffects && 0 !== (parentFiber.subtreeFlags & 10256);
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					commitHookEffectListMount(8, finishedWork);
					break;
				case 23: break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
					includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
					includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
			var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 22:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
					break;
				case 24:
					recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	var suspenseyCommitFlag = 8192;
	function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
		if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
	}
	function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
		switch (fiber.tag) {
			case 26:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (null !== fiber.memoizedState ? suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps) : (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber)));
				break;
			case 5:
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				fiber.flags & suspenseyCommitFlag && (fiber = fiber.stateNode, (committedLanes & 335544128) === committedLanes && suspendInstance(suspendedState, fiber));
				break;
			case 3:
			case 4:
				var previousHoistableRoot = currentHoistableRoot;
				currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo);
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				currentHoistableRoot = previousHoistableRoot;
				break;
			case 22:
				null === fiber.memoizedState && (previousHoistableRoot = fiber.alternate, null !== previousHoistableRoot && null !== previousHoistableRoot.memoizedState ? (previousHoistableRoot = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = previousHoistableRoot) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
				break;
			case 30:
				if (0 !== (fiber.flags & suspenseyCommitFlag) && (previousHoistableRoot = fiber.memoizedProps.name, null != previousHoistableRoot && "auto" !== previousHoistableRoot)) {
					var state = fiber.stateNode;
					state.paired = null;
					null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map());
					appearingViewTransitions.set(previousHoistableRoot, state);
				}
				recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
				break;
			default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
		}
	}
	function detachAlternateSiblings(parentFiber) {
		var previousFiber = parentFiber.alternate;
		if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
			previousFiber.child = null;
			do
				previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
			while (null !== parentFiber);
		}
	}
	function recursivelyTraversePassiveUnmountEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
	}
	function commitPassiveUnmountOnFiber(finishedWork) {
		switch (finishedWork.tag) {
			case 0:
			case 11:
			case 15:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
				break;
			case 3:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 12:
				recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			case 22:
				var instance = finishedWork.stateNode;
				null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
				break;
			default: recursivelyTraversePassiveUnmountEffects(finishedWork);
		}
	}
	function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
		var deletions = parentFiber.deletions;
		if (0 !== (parentFiber.flags & 16)) {
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i];
				nextEffect = childToDelete;
				commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
			}
			detachAlternateSiblings(parentFiber);
		}
		for (parentFiber = parentFiber.child; null !== parentFiber;) {
			deletions = parentFiber;
			switch (deletions.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, deletions, deletions.return);
					recursivelyTraverseDisconnectPassiveEffects(deletions);
					break;
				case 22:
					i = deletions.stateNode;
					i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
					break;
				default: recursivelyTraverseDisconnectPassiveEffects(deletions);
			}
			parentFiber = parentFiber.sibling;
		}
	}
	function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
		for (; null !== nextEffect;) {
			var fiber = nextEffect;
			switch (fiber.tag) {
				case 0:
				case 11:
				case 15:
					commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
					break;
				case 23:
				case 22:
					if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
						var cache = fiber.memoizedState.cachePool.pool;
						null != cache && cache.refCount++;
					}
					break;
				case 24: releaseCache(fiber.memoizedState.cache);
			}
			cache = fiber.child;
			if (null !== cache) cache.return = fiber, nextEffect = cache;
			else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
				cache = nextEffect;
				var sibling = cache.sibling, returnFiber = cache.return;
				detachFiberAfterEffects(cache);
				if (cache === fiber) {
					nextEffect = null;
					break a;
				}
				if (null !== sibling) {
					sibling.return = returnFiber;
					nextEffect = sibling;
					break a;
				}
				nextEffect = returnFiber;
			}
		}
	}
	var DefaultAsyncDispatcher = {
		getCacheForType: function(resourceType) {
			var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
			void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
			return cacheForType;
		},
		cacheSignal: function() {
			return readContext(CacheContext).controller.signal;
		}
	}, PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map, executionContext = 0, workInProgressRoot = null, workInProgress = null, workInProgressRootRenderLanes = 0, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, workInProgressRootDidSkipSuspendedSiblings = !1, workInProgressRootIsPrerendering = !1, workInProgressRootDidAttachPingListener = !1, entangledRenderLanes = 0, workInProgressRootExitStatus = 0, workInProgressRootSkippedLanes = 0, workInProgressRootInterleavedUpdatedLanes = 0, workInProgressRootPingedLanes = 0, workInProgressDeferredLane = 0, workInProgressSuspendedRetryLanes = 0, workInProgressRootConcurrentErrors = null, workInProgressRootRecoverableErrors = null, workInProgressRootDidIncludeRecursiveRenderUpdate = !1, globalMostRecentFallbackTime = 0, globalMostRecentTransitionTime = 0, workInProgressRootRenderTargetTime = 1e400, workInProgressTransitions = null, legacyErrorBoundariesThatAlreadyFailed = null, pendingEffectsStatus = 0, pendingEffectsRoot = null, pendingFinishedWork = null, pendingEffectsLanes = 0, pendingEffectsRemainingLanes = 0, pendingPassiveTransitions = null, pendingRecoverableErrors = null, pendingViewTransition = null, pendingViewTransitionEvents = null, pendingTransitionTypes = null, nestedUpdateCount = 0, rootWithNestedUpdates = null;
	function requestUpdateLane() {
		return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
	}
	function requestDeferredLane() {
		if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
			var lane = nextTransitionDeferredLane;
			nextTransitionDeferredLane <<= 1;
			0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
			workInProgressDeferredLane = lane;
		} else workInProgressDeferredLane = 536870912;
		lane = suspenseHandlerStackCursor.current;
		null !== lane && (lane.flags |= 32);
		return workInProgressDeferredLane;
	}
	function scheduleViewTransitionEvent(fiber, callback) {
		if (null != callback) {
			var state = fiber.stateNode, instance = state.ref;
			null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
			null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
			pendingViewTransitionEvents.push(callback.bind(null, instance));
		}
	}
	function scheduleUpdateOnFiber(root, fiber, lane) {
		if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		markRootUpdated$1(root, lane);
		if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
	}
	function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
		do {
			if (0 === exitStatus) {
				workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
				break;
			} else {
				forceSync = root$jscomp$0.current.alternate;
				if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
					exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
					renderWasConcurrent = !1;
					continue;
				}
				if (2 === exitStatus) {
					renderWasConcurrent = lanes;
					if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
					else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
					if (0 !== JSCompiler_inline_result) {
						lanes = JSCompiler_inline_result;
						a: {
							var root = root$jscomp$0;
							exitStatus = workInProgressRootConcurrentErrors;
							var wasRootDehydrated = root.current.memoizedState.isDehydrated;
							wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
							JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
							if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
								if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
									root.errorRecoveryDisabledLanes |= renderWasConcurrent;
									workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
									exitStatus = 4;
									break a;
								}
								renderWasConcurrent = workInProgressRootRecoverableErrors;
								workInProgressRootRecoverableErrors = exitStatus;
								null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
							}
							exitStatus = JSCompiler_inline_result;
						}
						renderWasConcurrent = !1;
						if (2 !== exitStatus) continue;
					}
				}
				if (1 === exitStatus) {
					prepareFreshStack(root$jscomp$0, 0);
					markRootSuspended(root$jscomp$0, lanes, 0, !0);
					break;
				}
				a: {
					shouldTimeSlice = root$jscomp$0;
					renderWasConcurrent = exitStatus;
					switch (renderWasConcurrent) {
						case 0:
						case 1: throw Error(formatProdErrorMessage(345));
						case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
						case 6:
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							break a;
						case 2:
							workInProgressRootRecoverableErrors = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(formatProdErrorMessage(329));
					}
					if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
						markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
						if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
						pendingEffectsLanes = lanes;
						shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
						break a;
					}
					completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
				}
			}
			break;
		} while (1);
		ensureRootIsScheduled(root$jscomp$0);
	}
	function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
		root.timeoutHandle = -1;
		var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
		suspendedCommitReason = null;
		if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
			if (suspendedCommitReason = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: noop$1
			}, appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && (subtreeFlags = suspendedCommitReason, isViewTransitionEligible = root.containerInfo, isViewTransitionEligible = (9 === isViewTransitionEligible.nodeType ? isViewTransitionEligible : isViewTransitionEligible.ownerDocument).__reactViewTransition, null != isViewTransitionEligible && (subtreeFlags.count++, subtreeFlags.waitingForViewTransition = !0, subtreeFlags = onUnsuspend.bind(subtreeFlags), isViewTransitionEligible.finished.then(subtreeFlags, subtreeFlags))), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
				pendingEffectsLanes = lanes;
				root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
				markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
				return;
			}
		}
		completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
	}
	function isRenderConsistentWithExternalStores(finishedWork) {
		for (var node = finishedWork;;) {
			var tag = node.tag;
			if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
				var check = tag[i], getSnapshot = check.getSnapshot;
				check = check.value;
				try {
					if (!objectIs(getSnapshot(), check)) return !1;
				} catch (error) {
					return !1;
				}
			}
			tag = node.child;
			if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
			else {
				if (node === finishedWork) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === finishedWork) return !0;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
		}
		return !0;
	}
	function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
		suspendedLanes = getEntangledLanes(root, suspendedLanes);
		suspendedLanes &= ~workInProgressRootPingedLanes;
		suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
		root.suspendedLanes |= suspendedLanes;
		root.pingedLanes &= ~suspendedLanes;
		didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
		didAttemptEntireTree = root.expirationTimes;
		for (var lanes = suspendedLanes; 0 < lanes;) {
			var index$6 = 31 - clz32(lanes), lane = 1 << index$6;
			didAttemptEntireTree[index$6] = -1;
			lanes &= ~lane;
		}
		0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
	}
	function flushSyncWork$1() {
		return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
	}
	function resetWorkInProgressStack() {
		if (null !== workInProgress) {
			if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
			else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
			for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
			workInProgress = null;
		}
	}
	function prepareFreshStack(root, lanes) {
		var timeoutHandle = root.timeoutHandle;
		-1 !== timeoutHandle && (root.timeoutHandle = -1, cancelTimeout(timeoutHandle));
		timeoutHandle = root.cancelPendingCommit;
		null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
		pendingEffectsLanes = 0;
		resetWorkInProgressStack();
		workInProgressRoot = root;
		workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
		workInProgressRootRenderLanes = lanes;
		workInProgressSuspendedReason = 0;
		workInProgressThrownValue = null;
		workInProgressRootDidSkipSuspendedSiblings = !1;
		workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		workInProgressRootDidAttachPingListener = !1;
		workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
		workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
		workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
		entangledRenderLanes = getEntangledLanes(root, lanes);
		finishQueueingConcurrentUpdates();
		return timeoutHandle;
	}
	function handleThrow(root, thrownValue) {
		currentlyRenderingFiber = null;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
		workInProgressThrownValue = thrownValue;
		null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
	}
	function shouldRemainOnPreviousScreen() {
		var handler = suspenseHandlerStackCursor.current;
		return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
	}
	function pushDispatcher() {
		var prevDispatcher = ReactSharedInternals.H;
		ReactSharedInternals.H = ContextOnlyDispatcher;
		return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
	}
	function pushAsyncDispatcher() {
		var prevAsyncDispatcher = ReactSharedInternals.A;
		ReactSharedInternals.A = DefaultAsyncDispatcher;
		return prevAsyncDispatcher;
	}
	function renderDidSuspendDelayIfPossible() {
		workInProgressRootExitStatus = 4;
		workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
		0 === (workInProgressRootSkippedLanes & 0x7ffffff) && 0 === (workInProgressRootInterleavedUpdatedLanes & 0x7ffffff) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
	}
	function renderRootSync(root, lanes, shouldYieldForPrerendering) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
		lanes = !1;
		var exitStatus = workInProgressRootExitStatus;
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
					switch (workInProgressSuspendedReason) {
						case 8:
							resetWorkInProgressStack();
							exitStatus = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							null === suspenseHandlerStackCursor.current && (lanes = !0);
							var reason = workInProgressSuspendedReason;
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
							if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
								exitStatus = 0;
								break a;
							}
							break;
						default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
					}
				}
				workLoopSync();
				exitStatus = workInProgressRootExitStatus;
				break;
			} catch (thrownValue$184) {
				handleThrow(root, thrownValue$184);
			}
		while (1);
		lanes && root.shellSuspendCounter++;
		lastContextDependency = currentlyRenderingFiber$1 = null;
		executionContext = prevExecutionContext;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
		return exitStatus;
	}
	function workLoopSync() {
		for (; null !== workInProgress;) performUnitOfWork(workInProgress);
	}
	function renderRootConcurrent(root, lanes) {
		var prevExecutionContext = executionContext;
		executionContext |= 2;
		var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
		workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
		a: do
			try {
				if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
					lanes = workInProgress;
					var thrownValue = workInProgressThrownValue;
					b: switch (workInProgressSuspendedReason) {
						case 1:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
							break;
						case 2:
						case 9:
							if (isThenableResolved(thrownValue)) {
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								replaySuspendedUnitOfWork(lanes);
								break;
							}
							lanes = function() {
								2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
								ensureRootIsScheduled(root);
							};
							thrownValue.then(lanes, lanes);
							break a;
						case 3:
							workInProgressSuspendedReason = 7;
							break a;
						case 4:
							workInProgressSuspendedReason = 5;
							break a;
						case 7:
							isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
							break;
						case 5:
							var resource = null;
							switch (workInProgress.tag) {
								case 26: resource = workInProgress.memoizedState;
								case 5:
								case 27:
									var hostFiber = workInProgress;
									if (resource ? preloadResource(resource) : hostFiber.stateNode.complete) {
										workInProgressSuspendedReason = 0;
										workInProgressThrownValue = null;
										var sibling = hostFiber.sibling;
										if (null !== sibling) workInProgress = sibling;
										else {
											var returnFiber = hostFiber.return;
											null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
										}
										break b;
									}
							}
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
							break;
						case 6:
							workInProgressSuspendedReason = 0;
							workInProgressThrownValue = null;
							throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
							break;
						case 8:
							resetWorkInProgressStack();
							workInProgressRootExitStatus = 6;
							break a;
						default: throw Error(formatProdErrorMessage(462));
					}
				}
				workLoopConcurrentByScheduler();
				break;
			} catch (thrownValue$186) {
				handleThrow(root, thrownValue$186);
			}
		while (1);
		lastContextDependency = currentlyRenderingFiber$1 = null;
		ReactSharedInternals.H = prevDispatcher;
		ReactSharedInternals.A = prevAsyncDispatcher;
		executionContext = prevExecutionContext;
		if (null !== workInProgress) return 0;
		workInProgressRoot = null;
		workInProgressRootRenderLanes = 0;
		finishQueueingConcurrentUpdates();
		return workInProgressRootExitStatus;
	}
	function workLoopConcurrentByScheduler() {
		for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
	}
	function performUnitOfWork(unitOfWork) {
		var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function replaySuspendedUnitOfWork(unitOfWork) {
		var next = unitOfWork;
		var current = next.alternate;
		switch (next.tag) {
			case 15:
			case 0:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
				break;
			case 11:
				next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
				break;
			case 5:
				resetHooksOnUnwind(next);
				var fiber = next;
				fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
			default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
		}
		unitOfWork.memoizedProps = unitOfWork.pendingProps;
		null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
	}
	function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
		lastContextDependency = currentlyRenderingFiber$1 = null;
		resetHooksOnUnwind(unitOfWork);
		thenableState$1 = null;
		thenableIndexCounter$1 = 0;
		var returnFiber = unitOfWork.return;
		try {
			if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
		} catch (error) {
			if (null !== returnFiber) throw workInProgress = returnFiber, error;
			workInProgressRootExitStatus = 1;
			logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
			workInProgress = null;
			return;
		}
		if (unitOfWork.flags & 32768) {
			if (isHydrating || 1 === suspendedReason) root = !0;
			else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
			else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
			unwindUnitOfWork(unitOfWork, root);
		} else completeUnitOfWork(unitOfWork);
	}
	function completeUnitOfWork(unitOfWork) {
		var completedWork = unitOfWork;
		do {
			if (0 !== (completedWork.flags & 32768)) {
				unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
				return;
			}
			unitOfWork = completedWork.return;
			var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
			if (null !== next) {
				workInProgress = next;
				return;
			}
			completedWork = completedWork.sibling;
			if (null !== completedWork) {
				workInProgress = completedWork;
				return;
			}
			workInProgress = completedWork = unitOfWork;
		} while (null !== completedWork);
		0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
	}
	function unwindUnitOfWork(unitOfWork, skipSiblings) {
		do {
			var next = unwindWork(unitOfWork.alternate, unitOfWork);
			if (null !== next) {
				next.flags &= 32767;
				workInProgress = next;
				return;
			}
			next = unitOfWork.return;
			null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
			if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
				workInProgress = unitOfWork;
				return;
			}
			workInProgress = unitOfWork = next;
		} while (null !== unitOfWork);
		workInProgressRootExitStatus = 6;
		workInProgress = null;
	}
	function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
		root.cancelPendingCommit = null;
		do
			flushPendingEffects();
		while (0 !== pendingEffectsStatus);
		if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
		if (null !== finishedWork) {
			if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
			root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
			pendingFinishedWork = finishedWork;
			pendingEffectsRoot = root;
			pendingEffectsLanes = lanes;
			pendingPassiveTransitions = transitions;
			pendingRecoverableErrors = recoverableErrors;
			commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
		}
	}
	function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
		var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
		pendingEffectsRemainingLanes = remainingLanes;
		remainingLanes |= concurrentlyUpdatedLanes;
		markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
		pendingViewTransitionEvents = null;
		(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
		0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback$1(NormalPriority$1, function() {
			flushPassiveEffects();
			return null;
		})) : (root.callbackNode = null, root.callbackPriority = 0);
		shouldStartViewTransition = !1;
		spawnedLane = 0 !== (finishedWork.flags & 13878);
		if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
			spawnedLane = ReactSharedInternals.T;
			ReactSharedInternals.T = null;
			updatedLanes = ReactDOMSharedInternals.p;
			ReactDOMSharedInternals.p = 2;
			suspendedRetryLanes = executionContext;
			executionContext |= 4;
			try {
				commitBeforeMutationEffects(root, finishedWork, lanes);
			} finally {
				executionContext = suspendedRetryLanes, ReactDOMSharedInternals.p = updatedLanes, ReactSharedInternals.T = spawnedLane;
			}
		}
		pendingEffectsStatus = 1;
		shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
	}
	function reportViewTransitionError(error) {
		if (0 !== pendingEffectsStatus) (0, pendingEffectsRoot.onRecoverableError)(error, { componentStack: null });
	}
	function flushAfterMutationEffects() {
		3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
	}
	function flushMutationEffects() {
		if (1 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
				rootMutationHasEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					inUpdateViewTransition = rootViewTransitionAffected = !1;
					commitMutationEffectsOnFiber(finishedWork, root, lanes);
					lanes = selectionInformation;
					var curFocusedElem = getActiveElementDeep(root.containerInfo), priorFocusedElem = lanes.focusedElem, priorSelectionRange = lanes.selectionRange;
					if (curFocusedElem !== priorFocusedElem && priorFocusedElem && priorFocusedElem.ownerDocument && containsNode(priorFocusedElem.ownerDocument.documentElement, priorFocusedElem)) {
						if (null !== priorSelectionRange && hasSelectionCapabilities(priorFocusedElem)) {
							var start = priorSelectionRange.start, end = priorSelectionRange.end;
							void 0 === end && (end = start);
							if ("selectionStart" in priorFocusedElem) priorFocusedElem.selectionStart = start, priorFocusedElem.selectionEnd = Math.min(end, priorFocusedElem.value.length);
							else {
								var doc = priorFocusedElem.ownerDocument || document, win = doc && doc.defaultView || window;
								if (win.getSelection) {
									var selection = win.getSelection(), length = priorFocusedElem.textContent.length, start$jscomp$0 = Math.min(priorSelectionRange.start, length), end$jscomp$0 = void 0 === priorSelectionRange.end ? start$jscomp$0 : Math.min(priorSelectionRange.end, length);
									!selection.extend && start$jscomp$0 > end$jscomp$0 && (curFocusedElem = end$jscomp$0, end$jscomp$0 = start$jscomp$0, start$jscomp$0 = curFocusedElem);
									var startMarker = getNodeForCharacterOffset(priorFocusedElem, start$jscomp$0), endMarker = getNodeForCharacterOffset(priorFocusedElem, end$jscomp$0);
									if (startMarker && endMarker && (1 !== selection.rangeCount || selection.anchorNode !== startMarker.node || selection.anchorOffset !== startMarker.offset || selection.focusNode !== endMarker.node || selection.focusOffset !== endMarker.offset)) {
										var range = doc.createRange();
										range.setStart(startMarker.node, startMarker.offset);
										selection.removeAllRanges();
										start$jscomp$0 > end$jscomp$0 ? (selection.addRange(range), selection.extend(endMarker.node, endMarker.offset)) : (range.setEnd(endMarker.node, endMarker.offset), selection.addRange(range));
									}
								}
							}
						}
						doc = [];
						for (selection = priorFocusedElem; selection = selection.parentNode;) 1 === selection.nodeType && doc.push({
							element: selection,
							left: selection.scrollLeft,
							top: selection.scrollTop
						});
						"function" === typeof priorFocusedElem.focus && priorFocusedElem.focus();
						for (priorFocusedElem = 0; priorFocusedElem < doc.length; priorFocusedElem++) {
							var info = doc[priorFocusedElem];
							info.element.scrollLeft = info.left;
							info.element.scrollTop = info.top;
						}
					}
					_enabled = !!eventsEnabled;
					selectionInformation = eventsEnabled = null;
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootMutationHasEffect;
				}
			}
			root.current = finishedWork;
			pendingEffectsStatus = 2;
		}
	}
	function flushLayoutEffects() {
		if (2 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
			if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
				rootHasLayoutEffect = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				var previousPriority = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				try {
					commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
				} finally {
					executionContext = prevExecutionContext, ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = rootHasLayoutEffect;
				}
			}
			pendingEffectsStatus = 3;
		}
	}
	function flushSpawnedWork() {
		if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
			pendingEffectsStatus = 0;
			var committedViewTransition = pendingViewTransition;
			pendingViewTransition = null;
			requestPaint();
			var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
			0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
			passiveSubtreeMask = root.pendingLanes;
			0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
			lanesToEventPriority(lanes);
			finishedWork = finishedWork.stateNode;
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
				injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
			} catch (err) {}
			if (null !== recoverableErrors) {
				finishedWork = ReactSharedInternals.T;
				passiveSubtreeMask = ReactDOMSharedInternals.p;
				ReactDOMSharedInternals.p = 2;
				ReactSharedInternals.T = null;
				try {
					for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
						var recoverableError = recoverableErrors[i];
						onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
					}
				} finally {
					ReactSharedInternals.T = finishedWork, ReactDOMSharedInternals.p = passiveSubtreeMask;
				}
			}
			recoverableErrors = pendingViewTransitionEvents;
			onRecoverableError = pendingTransitionTypes;
			pendingTransitionTypes = null;
			if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && committedViewTransition.finished.finally(finishedWork);
			0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
			ensureRootIsScheduled(root);
			passiveSubtreeMask = root.pendingLanes;
			0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
			flushSyncWorkAcrossRoots_impl(0, !1);
		}
	}
	function releaseRootPooledCache(root, remainingLanes) {
		0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
	}
	function flushPendingEffects() {
		null !== pendingViewTransition && (pendingViewTransition.skipTransition(), pendingViewTransition = null);
		flushMutationEffects();
		flushLayoutEffects();
		flushSpawnedWork();
		return flushPassiveEffects();
	}
	function flushPassiveEffects() {
		if (5 !== pendingEffectsStatus) return !1;
		var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
		pendingEffectsRemainingLanes = 0;
		var renderPriority = lanesToEventPriority(pendingEffectsLanes), prevTransition = ReactSharedInternals.T, previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 32 > renderPriority ? 32 : renderPriority;
			ReactSharedInternals.T = null;
			renderPriority = pendingPassiveTransitions;
			pendingPassiveTransitions = null;
			var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
			pendingEffectsStatus = 0;
			pendingFinishedWork = pendingEffectsRoot = null;
			pendingEffectsLanes = 0;
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
			var prevExecutionContext = executionContext;
			executionContext |= 4;
			commitPassiveUnmountOnFiber(root$jscomp$0.current);
			commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, renderPriority);
			executionContext = prevExecutionContext;
			flushSyncWorkAcrossRoots_impl(0, !1);
			if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
				injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
			} catch (err) {}
			return !0;
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition, releaseRootPooledCache(root, remainingLanes);
		}
	}
	function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
		sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
		sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
		rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
		null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
	}
	function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
		if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
		else for (; null !== nearestMountedAncestor;) {
			if (3 === nearestMountedAncestor.tag) {
				captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
				break;
			} else if (1 === nearestMountedAncestor.tag) {
				var instance = nearestMountedAncestor.stateNode;
				if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
					sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
					error = createClassErrorUpdate(2);
					instance = enqueueUpdate(nearestMountedAncestor, error, 2);
					null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
					break;
				}
			}
			nearestMountedAncestor = nearestMountedAncestor.return;
		}
	}
	function attachPingListener(root, wakeable, lanes) {
		var pingCache = root.pingCache;
		if (null === pingCache) {
			pingCache = root.pingCache = new PossiblyWeakMap();
			var threadIDs = /* @__PURE__ */ new Set();
			pingCache.set(wakeable, threadIDs);
		} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
		threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
	}
	function pingSuspendedRoot(root, wakeable, pingedLanes) {
		var pingCache = root.pingCache;
		null !== pingCache && pingCache.delete(wakeable);
		root.pingedLanes |= root.suspendedLanes & pingedLanes;
		root.warmLanes &= ~pingedLanes;
		workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
		ensureRootIsScheduled(root);
	}
	function retryTimedOutBoundary(boundaryFiber, retryLane) {
		0 === retryLane && (retryLane = claimNextRetryLane());
		boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
		null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
	}
	function retryDehydratedSuspenseBoundary(boundaryFiber) {
		var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
		null !== suspenseState && (retryLane = suspenseState.retryLane);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function resolveRetryWakeable(boundaryFiber, wakeable) {
		var retryLane = 0;
		switch (boundaryFiber.tag) {
			case 31:
			case 13:
				var retryCache = boundaryFiber.stateNode;
				var suspenseState = boundaryFiber.memoizedState;
				null !== suspenseState && (retryLane = suspenseState.retryLane);
				break;
			case 19:
				retryCache = boundaryFiber.stateNode;
				break;
			case 22:
				retryCache = boundaryFiber.stateNode._retryCache;
				break;
			default: throw Error(formatProdErrorMessage(314));
		}
		null !== retryCache && retryCache.delete(wakeable);
		retryTimedOutBoundary(boundaryFiber, retryLane);
	}
	function scheduleCallback$1(priorityLevel, callback) {
		return scheduleCallback$3(priorityLevel, callback);
	}
	var firstScheduledRoot = null, lastScheduledRoot = null, didScheduleMicrotask = !1, mightHavePendingSyncWork = !1, isFlushingWork = !1, currentEventTransitionLane = 0;
	function ensureRootIsScheduled(root) {
		root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
		mightHavePendingSyncWork = !0;
		didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
	}
	function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
		if (!isFlushingWork && mightHavePendingSyncWork) {
			isFlushingWork = !0;
			do {
				var didPerformSomeWork = !1;
				for (var root$190 = firstScheduledRoot; null !== root$190;) {
					if (!onlyLegacy) if (0 !== syncTransitionLanes) {
						var pendingLanes = root$190.pendingLanes;
						if (0 === pendingLanes) var JSCompiler_inline_result = 0;
						else {
							var suspendedLanes = root$190.suspendedLanes, pingedLanes = root$190.pingedLanes;
							JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
							JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
							JSCompiler_inline_result = JSCompiler_inline_result & 0xc000095 ? JSCompiler_inline_result & 0xc000095 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
						}
						0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root$190, root$190 === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root$190.cancelPendingCommit || -1 !== root$190.timeoutHandle), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root$190, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root$190, JSCompiler_inline_result));
					root$190 = root$190.next;
				}
			} while (didPerformSomeWork);
			isFlushingWork = !1;
		}
	}
	function processRootScheduleInImmediateTask() {
		processRootScheduleInMicrotask();
	}
	function processRootScheduleInMicrotask() {
		mightHavePendingSyncWork = didScheduleMicrotask = !1;
		var syncTransitionLanes = 0;
		0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
		for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
			var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
			if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
			else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
			root = next;
		}
		0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
		0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
	}
	function scheduleTaskForRootDuringMicrotask(root, currentTime) {
		for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
			var index$5 = 31 - clz32(lanes), lane = 1 << index$5, expirationTime = expirationTimes[index$5];
			if (-1 === expirationTime) {
				if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$5] = computeExpirationTime(lane, currentTime);
			} else expirationTime <= currentTime && (root.expiredLanes |= lane);
			lanes &= ~lane;
		}
		currentTime = workInProgressRoot;
		suspendedLanes = workInProgressRootRenderLanes;
		suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		pingedLanes = root.callbackNode;
		if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
		if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
			currentTime = suspendedLanes & -suspendedLanes;
			if (currentTime === root.callbackPriority) return currentTime;
			null !== pingedLanes && cancelCallback$1(pingedLanes);
			switch (lanesToEventPriority(suspendedLanes)) {
				case 2:
				case 8:
					suspendedLanes = UserBlockingPriority;
					break;
				case 32:
					suspendedLanes = NormalPriority$1;
					break;
				case 268435456:
					suspendedLanes = IdlePriority;
					break;
				default: suspendedLanes = NormalPriority$1;
			}
			pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
			suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
			root.callbackPriority = currentTime;
			root.callbackNode = suspendedLanes;
			return currentTime;
		}
		null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
		root.callbackPriority = 2;
		root.callbackNode = null;
		return 2;
	}
	function performWorkOnRootViaSchedulerTask(root, didTimeout) {
		if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
		var originalCallbackNode = root.callbackNode;
		if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
		var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
		workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || -1 !== root.timeoutHandle);
		if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
		performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
		scheduleTaskForRootDuringMicrotask(root, now());
		return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
	}
	function performSyncWorkOnRoot(root, lanes) {
		if (flushPendingEffects()) return null;
		performWorkOnRoot(root, lanes, !0);
	}
	function scheduleImmediateRootScheduleTask() {
		scheduleMicrotask(function() {
			0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
		});
	}
	function requestTransitionLane() {
		if (0 === currentEventTransitionLane) {
			var actionScopeLane = currentEntangledLane;
			0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
			currentEventTransitionLane = actionScopeLane;
		}
		return currentEventTransitionLane;
	}
	function coerceFormActionProp(actionProp) {
		return null == actionProp || "symbol" === typeof actionProp || "boolean" === typeof actionProp ? null : "function" === typeof actionProp ? actionProp : sanitizeURL(actionProp);
	}
	function extractEvents$1(dispatchQueue, domEventName, maybeTargetInst, nativeEvent, nativeEventTarget) {
		if ("submit" === domEventName && maybeTargetInst && maybeTargetInst.stateNode === nativeEventTarget) {
			var action = coerceFormActionProp((nativeEventTarget[internalPropsKey] || null).action), submitter = nativeEvent.submitter;
			submitter && (domEventName = (domEventName = submitter[internalPropsKey] || null) ? coerceFormActionProp(domEventName.formAction) : submitter.getAttribute("formAction"), null !== domEventName && (action = domEventName, submitter = null));
			var event = new SyntheticEvent("action", "action", null, nativeEvent, nativeEventTarget);
			dispatchQueue.push({
				event,
				listeners: [{
					instance: null,
					listener: function() {
						if (nativeEvent.defaultPrevented) {
							if (0 !== currentEventTransitionLane) {
								var formData = new FormData(nativeEventTarget, submitter);
								startHostTransition(maybeTargetInst, {
									pending: !0,
									data: formData,
									method: nativeEventTarget.method,
									action
								}, null, formData);
							}
						} else "function" === typeof action && (event.preventDefault(), formData = new FormData(nativeEventTarget, submitter), startHostTransition(maybeTargetInst, {
							pending: !0,
							data: formData,
							method: nativeEventTarget.method,
							action
						}, action, formData));
					},
					currentTarget: nativeEventTarget
				}]
			});
		}
	}
	for (var i$jscomp$inline_1667 = 0; i$jscomp$inline_1667 < simpleEventPluginEvents.length; i$jscomp$inline_1667++) {
		var eventName$jscomp$inline_1668 = simpleEventPluginEvents[i$jscomp$inline_1667];
		registerSimpleEvent(eventName$jscomp$inline_1668.toLowerCase(), "on" + (eventName$jscomp$inline_1668[0].toUpperCase() + eventName$jscomp$inline_1668.slice(1)));
	}
	registerSimpleEvent(ANIMATION_END, "onAnimationEnd");
	registerSimpleEvent(ANIMATION_ITERATION, "onAnimationIteration");
	registerSimpleEvent(ANIMATION_START, "onAnimationStart");
	registerSimpleEvent("dblclick", "onDoubleClick");
	registerSimpleEvent("focusin", "onFocus");
	registerSimpleEvent("focusout", "onBlur");
	registerSimpleEvent(TRANSITION_RUN, "onTransitionRun");
	registerSimpleEvent(TRANSITION_START, "onTransitionStart");
	registerSimpleEvent(TRANSITION_CANCEL, "onTransitionCancel");
	registerSimpleEvent(TRANSITION_END, "onTransitionEnd");
	registerDirectEvent("onMouseEnter", ["mouseout", "mouseover"]);
	registerDirectEvent("onMouseLeave", ["mouseout", "mouseover"]);
	registerDirectEvent("onPointerEnter", ["pointerout", "pointerover"]);
	registerDirectEvent("onPointerLeave", ["pointerout", "pointerover"]);
	registerTwoPhaseEvent("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
	registerTwoPhaseEvent("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
	registerTwoPhaseEvent("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]);
	registerTwoPhaseEvent("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
	registerTwoPhaseEvent("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var mediaEventTypes = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), nonDelegatedEvents = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(mediaEventTypes));
	function processDispatchQueue(dispatchQueue, eventSystemFlags) {
		eventSystemFlags = 0 !== (eventSystemFlags & 4);
		for (var i = 0; i < dispatchQueue.length; i++) {
			var _dispatchQueue$i = dispatchQueue[i], event = _dispatchQueue$i.event;
			_dispatchQueue$i = _dispatchQueue$i.listeners;
			a: {
				var previousInstance = void 0;
				if (eventSystemFlags) for (var i$jscomp$0 = _dispatchQueue$i.length - 1; 0 <= i$jscomp$0; i$jscomp$0--) {
					var _dispatchListeners$i = _dispatchQueue$i[i$jscomp$0], instance = _dispatchListeners$i.instance, currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
				else for (i$jscomp$0 = 0; i$jscomp$0 < _dispatchQueue$i.length; i$jscomp$0++) {
					_dispatchListeners$i = _dispatchQueue$i[i$jscomp$0];
					instance = _dispatchListeners$i.instance;
					currentTarget = _dispatchListeners$i.currentTarget;
					_dispatchListeners$i = _dispatchListeners$i.listener;
					if (instance !== previousInstance && event.isPropagationStopped()) break a;
					previousInstance = _dispatchListeners$i;
					event.currentTarget = currentTarget;
					try {
						previousInstance(event);
					} catch (error) {
						reportGlobalError(error);
					}
					event.currentTarget = null;
					previousInstance = instance;
				}
			}
		}
	}
	function listenToNonDelegatedEvent(domEventName, targetElement) {
		var JSCompiler_inline_result = targetElement[internalEventHandlersKey];
		void 0 === JSCompiler_inline_result && (JSCompiler_inline_result = targetElement[internalEventHandlersKey] = /* @__PURE__ */ new Set());
		var listenerSetKey = domEventName + "__bubble";
		JSCompiler_inline_result.has(listenerSetKey) || (addTrappedEventListener(targetElement, domEventName, 2, !1), JSCompiler_inline_result.add(listenerSetKey));
	}
	function listenToNativeEvent(domEventName, isCapturePhaseListener, target) {
		var eventSystemFlags = 0;
		isCapturePhaseListener && (eventSystemFlags |= 4);
		addTrappedEventListener(target, domEventName, eventSystemFlags, isCapturePhaseListener);
	}
	var listeningMarker = "_reactListening" + Math.random().toString(36).slice(2);
	function listenToAllSupportedEvents(rootContainerElement) {
		if (!rootContainerElement[listeningMarker]) {
			rootContainerElement[listeningMarker] = !0;
			allNativeEvents.forEach(function(domEventName) {
				"selectionchange" !== domEventName && (nonDelegatedEvents.has(domEventName) || listenToNativeEvent(domEventName, !1, rootContainerElement), listenToNativeEvent(domEventName, !0, rootContainerElement));
			});
			var ownerDocument = 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
			null === ownerDocument || ownerDocument[listeningMarker] || (ownerDocument[listeningMarker] = !0, listenToNativeEvent("selectionchange", !1, ownerDocument));
		}
	}
	function addTrappedEventListener(targetContainer, domEventName, eventSystemFlags, isCapturePhaseListener) {
		switch (getEventPriority(domEventName)) {
			case 2:
				var listenerWrapper = dispatchDiscreteEvent;
				break;
			case 8:
				listenerWrapper = dispatchContinuousEvent;
				break;
			default: listenerWrapper = dispatchEvent;
		}
		eventSystemFlags = listenerWrapper.bind(null, domEventName, eventSystemFlags, targetContainer);
		listenerWrapper = void 0;
		!passiveBrowserEventsSupported || "touchstart" !== domEventName && "touchmove" !== domEventName && "wheel" !== domEventName || (listenerWrapper = !0);
		isCapturePhaseListener ? void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, {
			capture: !0,
			passive: listenerWrapper
		}) : targetContainer.addEventListener(domEventName, eventSystemFlags, !0) : void 0 !== listenerWrapper ? targetContainer.addEventListener(domEventName, eventSystemFlags, { passive: listenerWrapper }) : targetContainer.addEventListener(domEventName, eventSystemFlags, !1);
	}
	function dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, targetInst$jscomp$0, targetContainer) {
		var ancestorInst = targetInst$jscomp$0;
		if (0 === (eventSystemFlags & 1) && 0 === (eventSystemFlags & 2) && null !== targetInst$jscomp$0) a: for (;;) {
			if (null === targetInst$jscomp$0) return;
			var nodeTag = targetInst$jscomp$0.tag;
			if (3 === nodeTag || 4 === nodeTag) {
				var container = targetInst$jscomp$0.stateNode.containerInfo;
				if (container === targetContainer) break;
				if (4 === nodeTag) for (nodeTag = targetInst$jscomp$0.return; null !== nodeTag;) {
					var grandTag = nodeTag.tag;
					if ((3 === grandTag || 4 === grandTag) && nodeTag.stateNode.containerInfo === targetContainer) return;
					nodeTag = nodeTag.return;
				}
				for (; null !== container;) {
					nodeTag = getClosestInstanceFromNode(container);
					if (null === nodeTag) return;
					grandTag = nodeTag.tag;
					if (5 === grandTag || 6 === grandTag || 26 === grandTag || 27 === grandTag) {
						targetInst$jscomp$0 = ancestorInst = nodeTag;
						continue a;
					}
					container = container.parentNode;
				}
			}
			targetInst$jscomp$0 = targetInst$jscomp$0.return;
		}
		batchedUpdates$1(function() {
			var targetInst = ancestorInst, nativeEventTarget = getEventTarget(nativeEvent), dispatchQueue = [];
			a: {
				var reactName = topLevelEventsToReactNames.get(domEventName);
				if (void 0 !== reactName) {
					var SyntheticEventCtor = SyntheticEvent, reactEventType = domEventName;
					switch (domEventName) {
						case "keypress": if (0 === getEventCharCode(nativeEvent)) break a;
						case "keydown":
						case "keyup":
							SyntheticEventCtor = SyntheticKeyboardEvent;
							break;
						case "focusin":
							reactEventType = "focus";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "focusout":
							reactEventType = "blur";
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "beforeblur":
						case "afterblur":
							SyntheticEventCtor = SyntheticFocusEvent;
							break;
						case "click": if (2 === nativeEvent.button) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							SyntheticEventCtor = SyntheticMouseEvent;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							SyntheticEventCtor = SyntheticDragEvent;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							SyntheticEventCtor = SyntheticTouchEvent;
							break;
						case ANIMATION_END:
						case ANIMATION_ITERATION:
						case ANIMATION_START:
							SyntheticEventCtor = SyntheticAnimationEvent;
							break;
						case TRANSITION_END:
							SyntheticEventCtor = SyntheticTransitionEvent;
							break;
						case "scroll":
						case "scrollend":
							SyntheticEventCtor = SyntheticUIEvent;
							break;
						case "wheel":
							SyntheticEventCtor = SyntheticWheelEvent;
							break;
						case "copy":
						case "cut":
						case "paste":
							SyntheticEventCtor = SyntheticClipboardEvent;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							SyntheticEventCtor = SyntheticPointerEvent;
							break;
						case "submit":
							SyntheticEventCtor = SyntheticSubmitEvent;
							break;
						case "toggle":
						case "beforetoggle": SyntheticEventCtor = SyntheticToggleEvent;
					}
					var inCapturePhase = 0 !== (eventSystemFlags & 4), accumulateTargetOnly = !inCapturePhase && ("scroll" === domEventName || "scrollend" === domEventName), reactEventName = inCapturePhase ? null !== reactName ? reactName + "Capture" : null : reactName;
					inCapturePhase = [];
					for (var instance = targetInst, lastHostComponent; null !== instance;) {
						var _instance = instance;
						lastHostComponent = _instance.stateNode;
						_instance = _instance.tag;
						5 !== _instance && 26 !== _instance && 27 !== _instance || null === lastHostComponent || null === reactEventName || (_instance = getListener(instance, reactEventName), null != _instance && inCapturePhase.push(createDispatchListener(instance, _instance, lastHostComponent)));
						if (accumulateTargetOnly) break;
						instance = instance.return;
					}
					0 < inCapturePhase.length && (reactName = new SyntheticEventCtor(reactName, reactEventType, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
						event: reactName,
						listeners: inCapturePhase
					}));
				}
			}
			if (0 === (eventSystemFlags & 7)) {
				a: {
					SyntheticEventCtor = "mouseover" === domEventName || "pointerover" === domEventName;
					reactName = "mouseout" === domEventName || "pointerout" === domEventName;
					if (SyntheticEventCtor && nativeEvent !== currentReplayingEvent && (reactEventType = nativeEvent.relatedTarget || nativeEvent.fromElement) && (getClosestInstanceFromNode(reactEventType) || reactEventType[internalContainerInstanceKey])) break a;
					if (reactName || SyntheticEventCtor) {
						reactEventType = nativeEventTarget.window === nativeEventTarget ? nativeEventTarget : (SyntheticEventCtor = nativeEventTarget.ownerDocument) ? SyntheticEventCtor.defaultView || SyntheticEventCtor.parentWindow : window;
						if (reactName) {
							if (SyntheticEventCtor = nativeEvent.relatedTarget || nativeEvent.toElement, reactName = targetInst, SyntheticEventCtor = SyntheticEventCtor ? getClosestInstanceFromNode(SyntheticEventCtor) : null, null !== SyntheticEventCtor && (accumulateTargetOnly = getNearestMountedFiber(SyntheticEventCtor), inCapturePhase = SyntheticEventCtor.tag, SyntheticEventCtor !== accumulateTargetOnly || 5 !== inCapturePhase && 27 !== inCapturePhase && 6 !== inCapturePhase)) SyntheticEventCtor = null;
						} else reactName = null, SyntheticEventCtor = targetInst;
						if (reactName !== SyntheticEventCtor) {
							inCapturePhase = SyntheticMouseEvent;
							_instance = "onMouseLeave";
							reactEventName = "onMouseEnter";
							instance = "mouse";
							if ("pointerout" === domEventName || "pointerover" === domEventName) inCapturePhase = SyntheticPointerEvent, _instance = "onPointerLeave", reactEventName = "onPointerEnter", instance = "pointer";
							accumulateTargetOnly = null == reactName ? reactEventType : getNodeFromInstance(reactName);
							lastHostComponent = null == SyntheticEventCtor ? reactEventType : getNodeFromInstance(SyntheticEventCtor);
							reactEventType = new inCapturePhase(_instance, instance + "leave", reactName, nativeEvent, nativeEventTarget);
							reactEventType.target = accumulateTargetOnly;
							reactEventType.relatedTarget = lastHostComponent;
							_instance = null;
							getClosestInstanceFromNode(nativeEventTarget) === targetInst && (inCapturePhase = new inCapturePhase(reactEventName, instance + "enter", SyntheticEventCtor, nativeEvent, nativeEventTarget), inCapturePhase.target = lastHostComponent, inCapturePhase.relatedTarget = accumulateTargetOnly, _instance = inCapturePhase);
							accumulateTargetOnly = _instance;
							inCapturePhase = reactName && SyntheticEventCtor ? getLowestCommonAncestor(reactName, SyntheticEventCtor, getParent) : null;
							null !== reactName && accumulateEnterLeaveListenersForEvent(dispatchQueue, reactEventType, reactName, inCapturePhase, !1);
							null !== SyntheticEventCtor && null !== accumulateTargetOnly && accumulateEnterLeaveListenersForEvent(dispatchQueue, accumulateTargetOnly, SyntheticEventCtor, inCapturePhase, !0);
						}
					}
				}
				a: {
					reactName = targetInst ? getNodeFromInstance(targetInst) : window;
					SyntheticEventCtor = reactName.nodeName && reactName.nodeName.toLowerCase();
					if ("select" === SyntheticEventCtor || "input" === SyntheticEventCtor && "file" === reactName.type) var getTargetInstFunc = getTargetInstForChangeEvent;
					else if (isTextInputElement(reactName)) if (isInputEventSupported) getTargetInstFunc = getTargetInstForInputOrChangeEvent;
					else {
						getTargetInstFunc = getTargetInstForInputEventPolyfill;
						var handleEventFunc = handleEventsForInputEventPolyfill;
					}
					else SyntheticEventCtor = reactName.nodeName, !SyntheticEventCtor || "input" !== SyntheticEventCtor.toLowerCase() || "checkbox" !== reactName.type && "radio" !== reactName.type ? targetInst && isCustomElement(targetInst.elementType) && (getTargetInstFunc = getTargetInstForChangeEvent) : getTargetInstFunc = getTargetInstForClickEvent;
					if (getTargetInstFunc && (getTargetInstFunc = getTargetInstFunc(domEventName, targetInst))) {
						createAndAccumulateChangeEvent(dispatchQueue, getTargetInstFunc, nativeEvent, nativeEventTarget);
						break a;
					}
					handleEventFunc && handleEventFunc(domEventName, reactName, targetInst);
				}
				handleEventFunc = targetInst ? getNodeFromInstance(targetInst) : window;
				switch (domEventName) {
					case "focusin":
						if (isTextInputElement(handleEventFunc) || "true" === handleEventFunc.contentEditable) activeElement = handleEventFunc, activeElementInst = targetInst, lastSelection = null;
						break;
					case "focusout":
						lastSelection = activeElementInst = activeElement = null;
						break;
					case "mousedown":
						mouseDown = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						mouseDown = !1;
						constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
						break;
					case "selectionchange": if (skipSelectionChangeEvent) break;
					case "keydown":
					case "keyup": constructSelectEvent(dispatchQueue, nativeEvent, nativeEventTarget);
				}
				var fallbackData;
				if (canUseCompositionEvent) b: {
					switch (domEventName) {
						case "compositionstart":
							var eventType = "onCompositionStart";
							break b;
						case "compositionend":
							eventType = "onCompositionEnd";
							break b;
						case "compositionupdate":
							eventType = "onCompositionUpdate";
							break b;
					}
					eventType = void 0;
				}
				else isComposing ? isFallbackCompositionEnd(domEventName, nativeEvent) && (eventType = "onCompositionEnd") : "keydown" === domEventName && 229 === nativeEvent.keyCode && (eventType = "onCompositionStart");
				eventType && (useFallbackCompositionData && "ko" !== nativeEvent.locale && (isComposing || "onCompositionStart" !== eventType ? "onCompositionEnd" === eventType && isComposing && (fallbackData = getData()) : (root = nativeEventTarget, startText = "value" in root ? root.value : root.textContent, isComposing = !0)), handleEventFunc = accumulateTwoPhaseListeners(targetInst, eventType), 0 < handleEventFunc.length && (eventType = new SyntheticCompositionEvent(eventType, domEventName, null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: eventType,
					listeners: handleEventFunc
				}), fallbackData ? eventType.data = fallbackData : (fallbackData = getDataFromCustomEvent(nativeEvent), null !== fallbackData && (eventType.data = fallbackData))));
				if (fallbackData = canUseTextInputEvent ? getNativeBeforeInputChars(domEventName, nativeEvent) : getFallbackBeforeInputChars(domEventName, nativeEvent)) eventType = accumulateTwoPhaseListeners(targetInst, "onBeforeInput"), 0 < eventType.length && (handleEventFunc = new SyntheticCompositionEvent("onBeforeInput", "beforeinput", null, nativeEvent, nativeEventTarget), dispatchQueue.push({
					event: handleEventFunc,
					listeners: eventType
				}), handleEventFunc.data = fallbackData);
				extractEvents$1(dispatchQueue, domEventName, targetInst, nativeEvent, nativeEventTarget);
			}
			processDispatchQueue(dispatchQueue, eventSystemFlags);
		});
	}
	function createDispatchListener(instance, listener, currentTarget) {
		return {
			instance,
			listener,
			currentTarget
		};
	}
	function accumulateTwoPhaseListeners(targetFiber, reactName) {
		for (var captureName = reactName + "Capture", listeners = []; null !== targetFiber;) {
			var _instance2 = targetFiber, stateNode = _instance2.stateNode;
			_instance2 = _instance2.tag;
			5 !== _instance2 && 26 !== _instance2 && 27 !== _instance2 || null === stateNode || (_instance2 = getListener(targetFiber, captureName), null != _instance2 && listeners.unshift(createDispatchListener(targetFiber, _instance2, stateNode)), _instance2 = getListener(targetFiber, reactName), null != _instance2 && listeners.push(createDispatchListener(targetFiber, _instance2, stateNode)));
			if (3 === targetFiber.tag) return listeners;
			targetFiber = targetFiber.return;
		}
		return [];
	}
	function getParent(inst) {
		if (null === inst) return null;
		do
			inst = inst.return;
		while (inst && 5 !== inst.tag && 27 !== inst.tag);
		return inst ? inst : null;
	}
	function accumulateEnterLeaveListenersForEvent(dispatchQueue, event, target, common, inCapturePhase) {
		for (var registrationName = event._reactName, listeners = []; null !== target && target !== common;) {
			var _instance3 = target, alternate = _instance3.alternate, stateNode = _instance3.stateNode;
			_instance3 = _instance3.tag;
			if (null !== alternate && alternate === common) break;
			5 !== _instance3 && 26 !== _instance3 && 27 !== _instance3 || null === stateNode || (alternate = stateNode, inCapturePhase ? (stateNode = getListener(target, registrationName), null != stateNode && listeners.unshift(createDispatchListener(target, stateNode, alternate))) : inCapturePhase || (stateNode = getListener(target, registrationName), null != stateNode && listeners.push(createDispatchListener(target, stateNode, alternate))));
			target = target.return;
		}
		0 !== listeners.length && dispatchQueue.push({
			event,
			listeners
		});
	}
	var NORMALIZE_NEWLINES_REGEX = /\r\n?/g, NORMALIZE_NULL_AND_REPLACEMENT_REGEX = /\u0000|\uFFFD/g;
	function normalizeMarkupForTextOrAttribute(markup) {
		return ("string" === typeof markup ? markup : "" + markup).replace(NORMALIZE_NEWLINES_REGEX, "\n").replace(NORMALIZE_NULL_AND_REPLACEMENT_REGEX, "");
	}
	function checkForUnmatchedText(serverText, clientText) {
		clientText = normalizeMarkupForTextOrAttribute(clientText);
		return normalizeMarkupForTextOrAttribute(serverText) === clientText ? !0 : !1;
	}
	function setProp(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "children":
				if ("string" === typeof value) "body" === tag || "textarea" === tag && "" === value || setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) "body" !== tag && setTextContent(domElement, "" + value);
				else return;
				break;
			case "className":
				setValueForKnownAttribute(domElement, "class", value);
				break;
			case "tabIndex":
				setValueForKnownAttribute(domElement, "tabindex", value);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				setValueForKnownAttribute(domElement, key, value);
				break;
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "data": if ("object" !== tag) {
				setValueForKnownAttribute(domElement, "data", value);
				break;
			}
			case "src":
			case "href":
				if ("" === value && ("a" !== tag || "href" !== key)) {
					domElement.removeAttribute(key);
					break;
				}
				if (null == value || "function" === typeof value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "action":
			case "formAction":
				if ("function" === typeof value) {
					domElement.setAttribute(key, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				} else "function" === typeof prevValue && ("formAction" === key ? ("input" !== tag && setProp(domElement, tag, "name", props.name, props, null), setProp(domElement, tag, "formEncType", props.formEncType, props, null), setProp(domElement, tag, "formMethod", props.formMethod, props, null), setProp(domElement, tag, "formTarget", props.formTarget, props, null)) : (setProp(domElement, tag, "encType", props.encType, props, null), setProp(domElement, tag, "method", props.method, props, null), setProp(domElement, tag, "target", props.target, props, null)));
				if (null == value || "symbol" === typeof value || "boolean" === typeof value) {
					domElement.removeAttribute(key);
					break;
				}
				value = sanitizeURL(value);
				domElement.setAttribute(key, value);
				break;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "multiple":
				domElement.multiple = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "muted":
				domElement.muted = value && "function" !== typeof value && "symbol" !== typeof value;
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (null == value || "function" === typeof value || "boolean" === typeof value || "symbol" === typeof value) {
					domElement.removeAttribute("xlink:href");
					break;
				}
				key = sanitizeURL(value);
				domElement.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", key);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, "") : domElement.removeAttribute(key);
				break;
			case "capture":
			case "download":
				!0 === value ? domElement.setAttribute(key, "") : !1 !== value && null != value && "function" !== typeof value && "symbol" !== typeof value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				null != value && "function" !== typeof value && "symbol" !== typeof value && !isNaN(value) && 1 <= value ? domElement.setAttribute(key, value) : domElement.removeAttribute(key);
				break;
			case "rowSpan":
			case "start":
				null == value || "function" === typeof value || "symbol" === typeof value || isNaN(value) ? domElement.removeAttribute(key) : domElement.setAttribute(key, value);
				break;
			case "popover":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				setValueForAttribute(domElement, "popover", value);
				break;
			case "xlinkActuate":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:actuate", value);
				break;
			case "xlinkArcrole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:arcrole", value);
				break;
			case "xlinkRole":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:role", value);
				break;
			case "xlinkShow":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:show", value);
				break;
			case "xlinkTitle":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:title", value);
				break;
			case "xlinkType":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/1999/xlink", "xlink:type", value);
				break;
			case "xmlBase":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:base", value);
				break;
			case "xmlLang":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:lang", value);
				break;
			case "xmlSpace":
				setValueForNamespacedAttribute(domElement, "http://www.w3.org/XML/1998/namespace", "xml:space", value);
				break;
			case "is":
				setValueForAttribute(domElement, "is", value);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < key.length) || "o" !== key[0] && "O" !== key[0] || "n" !== key[1] && "N" !== key[1]) key = aliases.get(key) || key, setValueForAttribute(domElement, key, value);
			else return;
		}
		viewTransitionMutationContext = !0;
	}
	function setPropOnCustomElement(domElement, tag, key, value, props, prevValue) {
		switch (key) {
			case "style":
				setValueForStyles(domElement, value, prevValue);
				return;
			case "dangerouslySetInnerHTML":
				if (null != value) {
					if ("object" !== typeof value || !("__html" in value)) throw Error(formatProdErrorMessage(61));
					key = value.__html;
					if (null != key) {
						if (null != props.children) throw Error(formatProdErrorMessage(60));
						(null != prevValue ? prevValue.__html : void 0) !== key && (domElement.innerHTML = key);
					}
				}
				break;
			case "children":
				if ("string" === typeof value) setTextContent(domElement, value);
				else if ("number" === typeof value || "bigint" === typeof value) setTextContent(domElement, "" + value);
				else return;
				break;
			case "onScroll":
				null != value && listenToNonDelegatedEvent("scroll", domElement);
				return;
			case "onScrollEnd":
				null != value && listenToNonDelegatedEvent("scrollend", domElement);
				return;
			case "onClick":
				null != value && (domElement.onclick = noop$1);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": return;
			case "innerText":
			case "textContent": return;
			default:
				if (!registrationNameDependencies.hasOwnProperty(key)) a: {
					if ("o" === key[0] && "n" === key[1] && (props = key.endsWith("Capture"), prevValue = key.slice(2, props ? key.length - 7 : void 0), tag = domElement[internalPropsKey] || null, tag = null != tag ? tag[key] : null, "function" === typeof tag && domElement.removeEventListener(prevValue, tag, props), "function" === typeof value)) {
						"function" !== typeof tag && null !== tag && (key in domElement ? domElement[key] = null : domElement.hasAttribute(key) && domElement.removeAttribute(key));
						domElement.addEventListener(prevValue, value, props);
						break a;
					}
					viewTransitionMutationContext = !0;
					key in domElement ? domElement[key] = value : !0 === value ? domElement.setAttribute(key, "") : setValueForAttribute(domElement, key, value);
				}
				return;
		}
		viewTransitionMutationContext = !0;
	}
	function setInitialProperties(domElement, tag, props) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				var hasSrc = !1, hasSrcSet = !1, propKey;
				for (propKey in props) if (props.hasOwnProperty(propKey)) {
					var propValue = props[propKey];
					if (null != propValue) switch (propKey) {
						case "src":
							hasSrc = !0;
							break;
						case "srcSet":
							hasSrcSet = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
						default: setProp(domElement, tag, propKey, propValue, props, null);
					}
				}
				hasSrcSet && setProp(domElement, tag, "srcSet", props.srcSet, props, null);
				hasSrc && setProp(domElement, tag, "src", props.src, props, null);
				return;
			case "input":
				listenToNonDelegatedEvent("invalid", domElement);
				var defaultValue = propKey = propValue = hasSrcSet = null, checked = null, defaultChecked = null;
				for (hasSrc in props) if (props.hasOwnProperty(hasSrc)) {
					var propValue$204 = props[hasSrc];
					if (null != propValue$204) switch (hasSrc) {
						case "name":
							hasSrcSet = propValue$204;
							break;
						case "type":
							propValue = propValue$204;
							break;
						case "checked":
							checked = propValue$204;
							break;
						case "defaultChecked":
							defaultChecked = propValue$204;
							break;
						case "value":
							propKey = propValue$204;
							break;
						case "defaultValue":
							defaultValue = propValue$204;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propValue$204) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: setProp(domElement, tag, hasSrc, propValue$204, props, null);
					}
				}
				initInput(domElement, propKey, defaultValue, checked, defaultChecked, propValue, hasSrcSet, !1);
				return;
			case "select":
				listenToNonDelegatedEvent("invalid", domElement);
				hasSrc = propValue = propKey = null;
				for (hasSrcSet in props) if (props.hasOwnProperty(hasSrcSet) && (defaultValue = props[hasSrcSet], null != defaultValue)) switch (hasSrcSet) {
					case "value":
						propKey = defaultValue;
						break;
					case "defaultValue":
						propValue = defaultValue;
						break;
					case "multiple": hasSrc = defaultValue;
					default: setProp(domElement, tag, hasSrcSet, defaultValue, props, null);
				}
				tag = propKey;
				props = propValue;
				domElement.multiple = !!hasSrc;
				null != tag ? updateOptions(domElement, !!hasSrc, tag, !1) : null != props && updateOptions(domElement, !!hasSrc, props, !0);
				return;
			case "textarea":
				listenToNonDelegatedEvent("invalid", domElement);
				propKey = hasSrcSet = hasSrc = null;
				for (propValue in props) if (props.hasOwnProperty(propValue) && (defaultValue = props[propValue], null != defaultValue)) switch (propValue) {
					case "value":
						hasSrc = defaultValue;
						break;
					case "defaultValue":
						hasSrcSet = defaultValue;
						break;
					case "children":
						propKey = defaultValue;
						break;
					case "dangerouslySetInnerHTML":
						if (null != defaultValue) throw Error(formatProdErrorMessage(91));
						break;
					default: setProp(domElement, tag, propValue, defaultValue, props, null);
				}
				initTextarea(domElement, hasSrc, hasSrcSet, propKey);
				return;
			case "option":
				for (checked in props) if (props.hasOwnProperty(checked) && (hasSrc = props[checked], null != hasSrc)) switch (checked) {
					case "selected":
						domElement.selected = hasSrc && "function" !== typeof hasSrc && "symbol" !== typeof hasSrc;
						break;
					default: setProp(domElement, tag, checked, hasSrc, props, null);
				}
				return;
			case "dialog":
				listenToNonDelegatedEvent("beforetoggle", domElement);
				listenToNonDelegatedEvent("toggle", domElement);
				listenToNonDelegatedEvent("cancel", domElement);
				listenToNonDelegatedEvent("close", domElement);
				break;
			case "iframe":
			case "object":
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "video":
			case "audio":
				for (hasSrc = 0; hasSrc < mediaEventTypes.length; hasSrc++) listenToNonDelegatedEvent(mediaEventTypes[hasSrc], domElement);
				break;
			case "image":
				listenToNonDelegatedEvent("error", domElement);
				listenToNonDelegatedEvent("load", domElement);
				break;
			case "details":
				listenToNonDelegatedEvent("toggle", domElement);
				break;
			case "embed":
			case "source":
			case "link": listenToNonDelegatedEvent("error", domElement), listenToNonDelegatedEvent("load", domElement);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (defaultChecked in props) if (props.hasOwnProperty(defaultChecked) && (hasSrc = props[defaultChecked], null != hasSrc)) switch (defaultChecked) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(formatProdErrorMessage(137, tag));
					default: setProp(domElement, tag, defaultChecked, hasSrc, props, null);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (propValue$204 in props) props.hasOwnProperty(propValue$204) && (hasSrc = props[propValue$204], void 0 !== hasSrc && setPropOnCustomElement(domElement, tag, propValue$204, hasSrc, props, void 0));
				return;
			}
		}
		for (defaultValue in props) props.hasOwnProperty(defaultValue) && (hasSrc = props[defaultValue], null != hasSrc && setProp(domElement, tag, defaultValue, hasSrc, props, null));
	}
	var emptyProps = {};
	function updateProperties(domElement, tag, lastProps, nextProps) {
		switch (tag) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var name = null, type = null, value = null, defaultValue = null, lastDefaultValue = null, checked = null, defaultChecked = null;
				for (propKey in lastProps) {
					var lastProp = lastProps[propKey];
					if (lastProps.hasOwnProperty(propKey) && null != lastProp) switch (propKey) {
						case "checked": break;
						case "value": break;
						case "defaultValue": lastDefaultValue = lastProp;
						default: nextProps.hasOwnProperty(propKey) || setProp(domElement, tag, propKey, null, nextProps, lastProp);
					}
				}
				for (var propKey$221 in nextProps) {
					var propKey = nextProps[propKey$221];
					lastProp = lastProps[propKey$221];
					if (nextProps.hasOwnProperty(propKey$221) && (null != propKey || null != lastProp)) switch (propKey$221) {
						case "type":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							type = propKey;
							break;
						case "name":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							name = propKey;
							break;
						case "checked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							checked = propKey;
							break;
						case "defaultChecked":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultChecked = propKey;
							break;
						case "value":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							value = propKey;
							break;
						case "defaultValue":
							propKey !== lastProp && (viewTransitionMutationContext = !0);
							defaultValue = propKey;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (null != propKey) throw Error(formatProdErrorMessage(137, tag));
							break;
						default: propKey !== lastProp && setProp(domElement, tag, propKey$221, propKey, nextProps, lastProp);
					}
				}
				updateInput(domElement, value, defaultValue, lastDefaultValue, checked, defaultChecked, type, name);
				return;
			case "select":
				propKey = value = defaultValue = propKey$221 = null;
				for (type in lastProps) if (lastDefaultValue = lastProps[type], lastProps.hasOwnProperty(type) && null != lastDefaultValue) switch (type) {
					case "value": break;
					case "multiple": propKey = lastDefaultValue;
					default: nextProps.hasOwnProperty(type) || setProp(domElement, tag, type, null, nextProps, lastDefaultValue);
				}
				for (name in nextProps) if (type = nextProps[name], lastDefaultValue = lastProps[name], nextProps.hasOwnProperty(name) && (null != type || null != lastDefaultValue)) switch (name) {
					case "value":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						propKey$221 = type;
						break;
					case "defaultValue":
						type !== lastDefaultValue && (viewTransitionMutationContext = !0);
						defaultValue = type;
						break;
					case "multiple": type !== lastDefaultValue && (viewTransitionMutationContext = !0), value = type;
					default: type !== lastDefaultValue && setProp(domElement, tag, name, type, nextProps, lastDefaultValue);
				}
				tag = defaultValue;
				lastProps = value;
				nextProps = propKey;
				null != propKey$221 ? updateOptions(domElement, !!lastProps, propKey$221, !1) : !!nextProps !== !!lastProps && (null != tag ? updateOptions(domElement, !!lastProps, tag, !0) : updateOptions(domElement, !!lastProps, lastProps ? [] : "", !1));
				return;
			case "textarea":
				propKey = propKey$221 = null;
				for (defaultValue in lastProps) if (name = lastProps[defaultValue], lastProps.hasOwnProperty(defaultValue) && null != name && !nextProps.hasOwnProperty(defaultValue)) switch (defaultValue) {
					case "value": break;
					case "children": break;
					default: setProp(domElement, tag, defaultValue, null, nextProps, name);
				}
				for (value in nextProps) if (name = nextProps[value], type = lastProps[value], nextProps.hasOwnProperty(value) && (null != name || null != type)) switch (value) {
					case "value":
						name !== type && (viewTransitionMutationContext = !0);
						propKey$221 = name;
						break;
					case "defaultValue":
						name !== type && (viewTransitionMutationContext = !0);
						propKey = name;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (null != name) throw Error(formatProdErrorMessage(91));
						break;
					default: name !== type && setProp(domElement, tag, value, name, nextProps, type);
				}
				updateTextarea(domElement, propKey$221, propKey);
				return;
			case "option":
				for (var propKey$237 in lastProps) if (propKey$221 = lastProps[propKey$237], lastProps.hasOwnProperty(propKey$237) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$237)) switch (propKey$237) {
					case "selected":
						domElement.selected = !1;
						break;
					default: setProp(domElement, tag, propKey$237, null, nextProps, propKey$221);
				}
				for (lastDefaultValue in nextProps) if (propKey$221 = nextProps[lastDefaultValue], propKey = lastProps[lastDefaultValue], nextProps.hasOwnProperty(lastDefaultValue) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (lastDefaultValue) {
					case "selected":
						propKey$221 !== propKey && (viewTransitionMutationContext = !0);
						domElement.selected = propKey$221 && "function" !== typeof propKey$221 && "symbol" !== typeof propKey$221;
						break;
					default: setProp(domElement, tag, lastDefaultValue, propKey$221, nextProps, propKey);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var propKey$242 in lastProps) propKey$221 = lastProps[propKey$242], lastProps.hasOwnProperty(propKey$242) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$242) && setProp(domElement, tag, propKey$242, null, nextProps, propKey$221);
				for (checked in nextProps) if (propKey$221 = nextProps[checked], propKey = lastProps[checked], nextProps.hasOwnProperty(checked) && propKey$221 !== propKey && (null != propKey$221 || null != propKey)) switch (checked) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (null != propKey$221) throw Error(formatProdErrorMessage(137, tag));
						break;
					default: setProp(domElement, tag, checked, propKey$221, nextProps, propKey);
				}
				return;
			default: if (isCustomElement(tag)) {
				for (var propKey$247 in lastProps) propKey$221 = lastProps[propKey$247], lastProps.hasOwnProperty(propKey$247) && void 0 !== propKey$221 && !nextProps.hasOwnProperty(propKey$247) && setPropOnCustomElement(domElement, tag, propKey$247, void 0, nextProps, propKey$221);
				for (defaultChecked in nextProps) propKey$221 = nextProps[defaultChecked], propKey = lastProps[defaultChecked], !nextProps.hasOwnProperty(defaultChecked) || propKey$221 === propKey || void 0 === propKey$221 && void 0 === propKey || setPropOnCustomElement(domElement, tag, defaultChecked, propKey$221, nextProps, propKey);
				return;
			}
		}
		for (var propKey$252 in lastProps) propKey$221 = lastProps[propKey$252], lastProps.hasOwnProperty(propKey$252) && null != propKey$221 && !nextProps.hasOwnProperty(propKey$252) && setProp(domElement, tag, propKey$252, null, nextProps, propKey$221);
		for (lastProp in nextProps) propKey$221 = nextProps[lastProp], propKey = lastProps[lastProp], !nextProps.hasOwnProperty(lastProp) || propKey$221 === propKey || null == propKey$221 && null == propKey || setProp(domElement, tag, lastProp, propKey$221, nextProps, propKey);
	}
	function isLikelyStaticResource(initiatorType) {
		switch (initiatorType) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function estimateBandwidth() {
		if ("function" === typeof performance.getEntriesByType) {
			for (var count = 0, bits = 0, resourceEntries = performance.getEntriesByType("resource"), i = 0; i < resourceEntries.length; i++) {
				var entry = resourceEntries[i], transferSize = entry.transferSize, initiatorType = entry.initiatorType, duration = entry.duration;
				if (transferSize && duration && isLikelyStaticResource(initiatorType)) {
					initiatorType = 0;
					duration = entry.responseEnd;
					for (i += 1; i < resourceEntries.length; i++) {
						var overlapEntry = resourceEntries[i], overlapStartTime = overlapEntry.startTime;
						if (overlapStartTime > duration) break;
						var overlapTransferSize = overlapEntry.transferSize, overlapInitiatorType = overlapEntry.initiatorType;
						overlapTransferSize && isLikelyStaticResource(overlapInitiatorType) && (overlapEntry = overlapEntry.responseEnd, initiatorType += overlapTransferSize * (overlapEntry < duration ? 1 : (duration - overlapStartTime) / (overlapEntry - overlapStartTime)));
					}
					--i;
					bits += 8 * (transferSize + initiatorType) / (entry.duration / 1e3);
					count++;
					if (10 < count) break;
				}
			}
			if (0 < count) return bits / count / 1e6;
		}
		return navigator.connection && (count = navigator.connection.downlink, "number" === typeof count) ? count : 5;
	}
	var eventsEnabled = null, selectionInformation = null;
	function getOwnerDocumentFromRootContainer(rootContainerElement) {
		return 9 === rootContainerElement.nodeType ? rootContainerElement : rootContainerElement.ownerDocument;
	}
	function getOwnHostContext(namespaceURI) {
		switch (namespaceURI) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function getChildHostContextProd(parentNamespace, type) {
		if (0 === parentNamespace) switch (type) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return 1 === parentNamespace && "foreignObject" === type ? 0 : parentNamespace;
	}
	function createHoistableInstance(type, props, rootContainerInstance, internalInstanceHandle) {
		rootContainerInstance = getOwnerDocumentFromRootContainer(rootContainerInstance).createElement(type);
		rootContainerInstance[internalInstanceKey] = internalInstanceHandle;
		rootContainerInstance[internalPropsKey] = props;
		setInitialProperties(rootContainerInstance, type, props);
		markNodeAsHoistable(rootContainerInstance);
		return rootContainerInstance;
	}
	function shouldSetTextContent(type, props) {
		return "textarea" === type || "noscript" === type || "string" === typeof props.children || "number" === typeof props.children || "bigint" === typeof props.children || "object" === typeof props.dangerouslySetInnerHTML && null !== props.dangerouslySetInnerHTML && null != props.dangerouslySetInnerHTML.__html;
	}
	var currentPopstateTransitionEvent = null;
	function shouldAttemptEagerTransition() {
		var event = window.event;
		if (event && "popstate" === event.type) {
			if (event === currentPopstateTransitionEvent) return !1;
			currentPopstateTransitionEvent = event;
			return !0;
		}
		currentPopstateTransitionEvent = null;
		return !1;
	}
	var scheduleTimeout = "function" === typeof setTimeout ? setTimeout : void 0, cancelTimeout = "function" === typeof clearTimeout ? clearTimeout : void 0, localPromise = "function" === typeof Promise ? Promise : void 0, localRequestAnimationFrame = "function" === typeof requestAnimationFrame ? requestAnimationFrame : scheduleTimeout, scheduleMicrotask = "function" === typeof queueMicrotask ? queueMicrotask : "undefined" !== typeof localPromise ? function(callback) {
		return localPromise.resolve(null).then(callback).catch(handleErrorInNextTick);
	} : scheduleTimeout;
	function handleErrorInNextTick(error) {
		setTimeout(function() {
			throw error;
		});
	}
	function isSingletonScope(type) {
		return "head" === type;
	}
	function clearHydrationBoundary(parentInstance, hydrationInstance) {
		var node = hydrationInstance, depth = 0;
		do {
			var nextNode = node.nextSibling;
			parentInstance.removeChild(node);
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node || "/&" === node) {
				if (0 === depth) {
					parentInstance.removeChild(nextNode);
					retryIfBlockedOn(hydrationInstance);
					return;
				}
				depth--;
			} else if ("$" === node || "$?" === node || "$~" === node || "$!" === node || "&" === node) depth++;
			else if ("html" === node) clearSingletonPreambleContribution(parentInstance.ownerDocument.documentElement);
			else if ("head" === node) {
				node = parentInstance.ownerDocument.head;
				clearSingletonPreambleContribution(node);
				for (var node$jscomp$0 = node.firstChild; node$jscomp$0;) {
					var nextNode$jscomp$0 = node$jscomp$0.nextSibling, nodeName = node$jscomp$0.nodeName;
					node$jscomp$0[internalHoistableMarker] || "SCRIPT" === nodeName || "STYLE" === nodeName || "LINK" === nodeName && "stylesheet" === node$jscomp$0.rel.toLowerCase() || node.removeChild(node$jscomp$0);
					node$jscomp$0 = nextNode$jscomp$0;
				}
			} else "body" === node && clearSingletonPreambleContribution(parentInstance.ownerDocument.body);
			node = nextNode;
		} while (node);
		retryIfBlockedOn(hydrationInstance);
	}
	function hideOrUnhideDehydratedBoundary(suspenseInstance, isHidden) {
		var node = suspenseInstance;
		suspenseInstance = 0;
		do {
			var nextNode = node.nextSibling;
			1 === node.nodeType ? isHidden ? (node._stashedDisplay = node.style.display, node.style.display = "none") : (node.style.display = node._stashedDisplay || "", "" === node.getAttribute("style") && node.removeAttribute("style")) : 3 === node.nodeType && (isHidden ? (node._stashedText = node.nodeValue, node.nodeValue = "") : node.nodeValue = node._stashedText || "");
			if (nextNode && 8 === nextNode.nodeType) if (node = nextNode.data, "/$" === node) if (0 === suspenseInstance) break;
			else suspenseInstance--;
			else "$" !== node && "$?" !== node && "$~" !== node && "$!" !== node || suspenseInstance++;
			node = nextNode;
		} while (node);
	}
	function applyViewTransitionName(instance, name, className) {
		name = CSS.escape(name) !== name ? "r-" + btoa(name).replace(/=/g, "") : name;
		instance.style.viewTransitionName = name;
		null != className && (instance.style.viewTransitionClass = className);
		className = getComputedStyle(instance);
		if ("inline" === className.display) {
			name = instance.getClientRects();
			if (1 === name.length) var JSCompiler_inline_result = 1;
			else for (var i = JSCompiler_inline_result = 0; i < name.length; i++) {
				var rect = name[i];
				0 < rect.width && 0 < rect.height && JSCompiler_inline_result++;
			}
			1 === JSCompiler_inline_result && (instance = instance.style, instance.display = 1 === name.length ? "inline-block" : "block", instance.marginTop = "-" + className.paddingTop, instance.marginBottom = "-" + className.paddingBottom);
		}
	}
	function restoreViewTransitionName(instance, props) {
		instance = instance.style;
		props = props.style;
		var viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionName") ? props.viewTransitionName : props.hasOwnProperty("view-transition-name") ? props["view-transition-name"] : null : null;
		instance.viewTransitionName = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		viewTransitionName = null != props ? props.hasOwnProperty("viewTransitionClass") ? props.viewTransitionClass : props.hasOwnProperty("view-transition-class") ? props["view-transition-class"] : null : null;
		instance.viewTransitionClass = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : ("" + viewTransitionName).trim();
		"inline-block" === instance.display && (null == props ? instance.display = instance.margin = "" : (viewTransitionName = props.display, instance.display = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, viewTransitionName = props.margin, null != viewTransitionName ? instance.margin = viewTransitionName : (viewTransitionName = props.hasOwnProperty("marginTop") ? props.marginTop : props["margin-top"], instance.marginTop = null == viewTransitionName || "boolean" === typeof viewTransitionName ? "" : viewTransitionName, props = props.hasOwnProperty("marginBottom") ? props.marginBottom : props["margin-bottom"], instance.marginBottom = null == props || "boolean" === typeof props ? "" : props)));
	}
	function createMeasurement(rect, computedStyle, element) {
		element = element.ownerDocument.defaultView;
		return {
			rect,
			abs: "absolute" === computedStyle.position || "fixed" === computedStyle.position,
			clip: "none" !== computedStyle.clipPath || "visible" !== computedStyle.overflow || "none" !== computedStyle.filter || "none" !== computedStyle.mask || "none" !== computedStyle.mask || "0px" !== computedStyle.borderRadius,
			view: 0 <= rect.bottom && 0 <= rect.right && rect.top <= element.innerHeight && rect.left <= element.innerWidth
		};
	}
	function measureInstance(instance) {
		return createMeasurement(instance.getBoundingClientRect(), getComputedStyle(instance), instance);
	}
	function measureClonedInstance(instance) {
		var measuredRect = instance.getBoundingClientRect();
		measuredRect = new DOMRect(measuredRect.x + 2e4, measuredRect.y + 2e4, measuredRect.width, measuredRect.height);
		var computedStyle = getComputedStyle(instance);
		return createMeasurement(measuredRect, computedStyle, instance);
	}
	function forceLayout(ownerDocument) {
		return ownerDocument.documentElement.clientHeight;
	}
	function waitForImageToLoad(resolve) {
		this.addEventListener("load", resolve);
		this.addEventListener("error", resolve);
	}
	function startViewTransition(suspendedState, rootContainer, transitionTypes, mutationCallback, layoutCallback, afterMutationCallback, spawnedWorkCallback, passiveCallback, errorCallback) {
		var ownerDocument = 9 === rootContainer.nodeType ? rootContainer : rootContainer.ownerDocument;
		try {
			var transition = ownerDocument.startViewTransition({
				update: function() {
					var ownerWindow = ownerDocument.defaultView, pendingNavigation = ownerWindow.navigation && ownerWindow.navigation.transition, previousFontLoadingStatus = ownerDocument.fonts.status;
					mutationCallback();
					var blockingPromises = [];
					"loaded" === previousFontLoadingStatus && (forceLayout(ownerDocument), "loading" === ownerDocument.fonts.status && blockingPromises.push(ownerDocument.fonts.ready));
					previousFontLoadingStatus = blockingPromises.length;
					if (null !== suspendedState) for (var suspenseyImages = suspendedState.suspenseyImages, imgBytes = 0, i = 0; i < suspenseyImages.length; i++) {
						var suspenseyImage = suspenseyImages[i];
						if (!suspenseyImage.complete) {
							var rect = suspenseyImage.getBoundingClientRect();
							if (0 < rect.bottom && 0 < rect.right && rect.top < ownerWindow.innerHeight && rect.left < ownerWindow.innerWidth) {
								imgBytes += estimateImageBytes(suspenseyImage);
								if (imgBytes > estimatedBytesWithinLimit) {
									blockingPromises.length = previousFontLoadingStatus;
									break;
								}
								suspenseyImage = new Promise(waitForImageToLoad.bind(suspenseyImage));
								blockingPromises.push(suspenseyImage);
							}
						}
					}
					if (0 < blockingPromises.length) return ownerWindow = Promise.race([Promise.all(blockingPromises), new Promise(function(resolve) {
						return setTimeout(resolve, 500);
					})]).then(layoutCallback, layoutCallback), (pendingNavigation ? Promise.allSettled([pendingNavigation.finished, ownerWindow]) : ownerWindow).then(afterMutationCallback, afterMutationCallback);
					layoutCallback();
					if (pendingNavigation) return pendingNavigation.finished.then(afterMutationCallback, afterMutationCallback);
					afterMutationCallback();
				},
				types: transitionTypes
			});
			ownerDocument.__reactViewTransition = transition;
			var viewTransitionAnimations = [];
			transition.ready.then(function() {
				for (var animations = ownerDocument.documentElement.getAnimations({ subtree: !0 }), i = 0; i < animations.length; i++) {
					var animation = animations[i], effect = animation.effect, pseudoElement = effect.pseudoElement;
					if (null != pseudoElement && pseudoElement.startsWith("::view-transition")) {
						viewTransitionAnimations.push(animation);
						animation = effect.getKeyframes();
						for (var height = pseudoElement = void 0, unchangedDimensions = !0, j = 0; j < animation.length; j++) {
							var keyframe = animation[j], w = keyframe.width;
							if (void 0 === pseudoElement) pseudoElement = w;
							else if (pseudoElement !== w) {
								unchangedDimensions = !1;
								break;
							}
							w = keyframe.height;
							if (void 0 === height) height = w;
							else if (height !== w) {
								unchangedDimensions = !1;
								break;
							}
							delete keyframe.width;
							delete keyframe.height;
							"none" === keyframe.transform && delete keyframe.transform;
						}
						unchangedDimensions && void 0 !== pseudoElement && void 0 !== height && (effect.setKeyframes(animation), unchangedDimensions = getComputedStyle(effect.target, effect.pseudoElement), unchangedDimensions.width !== pseudoElement || unchangedDimensions.height !== height) && (unchangedDimensions = animation[0], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, unchangedDimensions = animation[animation.length - 1], unchangedDimensions.width = pseudoElement, unchangedDimensions.height = height, effect.setKeyframes(animation));
					}
				}
				spawnedWorkCallback();
			}, function(error) {
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				try {
					if ("object" === typeof error && null !== error) switch (error.name) {
						case "InvalidStateError": if ("View transition was skipped because document visibility state is hidden." === error.message || "Skipping view transition because document visibility state has become hidden." === error.message || "Skipping view transition because viewport size changed." === error.message || "Transition was aborted because of invalid state" === error.message) error = null;
					}
					null !== error && errorCallback(error);
				} finally {
					mutationCallback(), layoutCallback(), spawnedWorkCallback();
				}
			});
			transition.finished.finally(function() {
				for (var i = 0; i < viewTransitionAnimations.length; i++) viewTransitionAnimations[i].cancel();
				ownerDocument.__reactViewTransition === transition && (ownerDocument.__reactViewTransition = null);
				passiveCallback();
			});
			return transition;
		} catch (x) {
			return mutationCallback(), layoutCallback(), spawnedWorkCallback(), null;
		}
	}
	function ViewTransitionPseudoElement(pseudo, name) {
		this._scope = document.documentElement;
		this._selector = "::view-transition-" + pseudo + "(" + name + ")";
	}
	ViewTransitionPseudoElement.prototype.animate = function(keyframes, options) {
		options = "number" === typeof options ? { duration: options } : assign({}, options);
		options.pseudoElement = this._selector;
		return this._scope.animate(keyframes, options);
	};
	ViewTransitionPseudoElement.prototype.getAnimations = function() {
		for (var scope = this._scope, selector = this._selector, animations = scope.getAnimations({ subtree: !0 }), result = [], i = 0; i < animations.length; i++) {
			var effect = animations[i].effect;
			null !== effect && effect.target === scope && effect.pseudoElement === selector && result.push(animations[i]);
		}
		return result;
	};
	ViewTransitionPseudoElement.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function createViewTransitionInstance(name) {
		return {
			name,
			group: new ViewTransitionPseudoElement("group", name),
			imagePair: new ViewTransitionPseudoElement("image-pair", name),
			old: new ViewTransitionPseudoElement("old", name),
			new: new ViewTransitionPseudoElement("new", name)
		};
	}
	function FragmentInstance(fragmentFiber) {
		this._fragmentFiber = fragmentFiber;
		this._observers = this._eventListeners = null;
	}
	FragmentInstance.prototype.addEventListener = function(type, listener, optionsOrUseCapture) {
		var signal = null, cleanup = null;
		if (null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && (signal = optionsOrUseCapture.signal || null, null !== signal && signal.aborted)) return;
		null === this._eventListeners && (this._eventListeners = []);
		var listeners = this._eventListeners;
		if (-1 === indexOfEventListener(listeners, type, listener, optionsOrUseCapture)) {
			var fragmentInstance = this, attachedListener = listener;
			null != optionsOrUseCapture && "boolean" !== typeof optionsOrUseCapture && !0 === optionsOrUseCapture.once && (attachedListener = function(event) {
				fragmentInstance.removeEventListener(type, listener, optionsOrUseCapture);
				"function" === typeof listener ? listener.call(this, event) : listener.handleEvent(event);
			});
			null !== signal && (cleanup = fragmentInstance.removeEventListener.bind(fragmentInstance, type, listener, optionsOrUseCapture), signal.addEventListener("abort", cleanup, { once: !0 }), cleanup = signal.removeEventListener.bind(signal, "abort", cleanup));
			signal = getAttachOptions(optionsOrUseCapture);
			listeners.push({
				type,
				listener,
				optionsOrUseCapture,
				attachedListener,
				cleanup
			});
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, addEventListenerToChild, type, attachedListener, signal);
		}
		this._eventListeners = listeners;
	};
	function addEventListenerToChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).addEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	FragmentInstance.prototype.removeEventListener = function(type, listener, optionsOrUseCapture) {
		var listeners = this._eventListeners;
		if (null !== listeners && (listener = indexOfEventListener(listeners, type, listener, optionsOrUseCapture), -1 !== listener)) {
			var _listeners$index = listeners[listener];
			optionsOrUseCapture = _listeners$index.attachedListener;
			var cleanup = _listeners$index.cleanup;
			_listeners$index = getAttachOptions(_listeners$index.optionsOrUseCapture);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, removeEventListenerFromChild, type, optionsOrUseCapture, _listeners$index);
			listeners.splice(listener, 1);
			null !== cleanup && cleanup();
		}
	};
	function removeEventListenerFromChild(child, type, listener, optionsOrUseCapture) {
		getInstanceFromHostFiber(child).removeEventListener(type, listener, optionsOrUseCapture);
		return !1;
	}
	function getAttachOptions(opts) {
		return null != opts && "boolean" !== typeof opts && (!0 === opts.once || opts.signal instanceof AbortSignal) ? {
			capture: opts.capture,
			passive: opts.passive
		} : opts;
	}
	function normalizeListenerOptions(opts) {
		return null == opts ? "c=0" : "boolean" === typeof opts ? "c=" + (opts ? "1" : "0") : "c=" + (opts.capture ? "1" : "0");
	}
	function indexOfEventListener(eventListeners, type, listener, optionsOrUseCapture) {
		if (0 === eventListeners.length) return -1;
		optionsOrUseCapture = normalizeListenerOptions(optionsOrUseCapture);
		for (var i = 0; i < eventListeners.length; i++) {
			var item = eventListeners[i];
			if (item.type === type && item.listener === listener && normalizeListenerOptions(item.optionsOrUseCapture) === optionsOrUseCapture) return i;
		}
		return -1;
	}
	FragmentInstance.prototype.dispatchEvent = function(event) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return !0;
		parentHostFiber = getInstanceFromHostFiber(parentHostFiber);
		var eventListeners = this._eventListeners;
		if (null !== eventListeners && 0 < eventListeners.length || !event.bubbles) {
			var temp = 9 === parentHostFiber.nodeType ? parentHostFiber.createComment("") : document.createTextNode("");
			if (eventListeners) for (var i = 0; i < eventListeners.length; i++) {
				var _eventListeners$i = eventListeners[i];
				temp.addEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			}
			parentHostFiber.appendChild(temp);
			event = temp.dispatchEvent(event);
			if (eventListeners) for (i = 0; i < eventListeners.length; i++) _eventListeners$i = eventListeners[i], temp.removeEventListener(_eventListeners$i.type, _eventListeners$i.attachedListener, getAttachOptions(_eventListeners$i.optionsOrUseCapture));
			parentHostFiber.removeChild(temp);
			return event;
		}
		return parentHostFiber.dispatchEvent(event);
	};
	FragmentInstance.prototype.focus = function(focusOptions) {
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, setFocusOnFiberIfFocusable, focusOptions, void 0, void 0);
	};
	function setFocusOnFiberIfFocusable(fiber, focusOptions) {
		if (6 === fiber.tag) return !1;
		fiber = getInstanceFromHostFiber(fiber);
		return setFocusIfFocusable(fiber, focusOptions);
	}
	FragmentInstance.prototype.focusLast = function(focusOptions) {
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !0, collectChildren, children, void 0, void 0);
		for (var i = children.length - 1; 0 <= i && !setFocusOnFiberIfFocusable(children[i], focusOptions); i--);
	};
	function collectChildren(child, collection) {
		collection.push(child);
		return !1;
	}
	FragmentInstance.prototype.blur = function() {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		null !== parentHostFiber && (parentHostFiber = getInstanceFromHostFiber(parentHostFiber), parentHostFiber = getOwnerDocumentFromRootContainer(parentHostFiber).activeElement, null !== parentHostFiber && traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, blurActiveElementWithinFragment, parentHostFiber, void 0, void 0));
	};
	function blurActiveElementWithinFragment(child, activeElement) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		return child === activeElement || child.contains(activeElement) ? (activeElement.blur(), !0) : !1;
	}
	FragmentInstance.prototype.observeUsing = function(observer) {
		null === this._observers && (this._observers = /* @__PURE__ */ new Set());
		this._observers.add(observer);
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, observeChild, observer, void 0, void 0);
	};
	function observeChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.observe(child);
		return !1;
	}
	FragmentInstance.prototype.unobserveUsing = function(observer) {
		var observers = this._observers;
		if (null !== observers && observers.has(observer)) {
			observers.delete(observer);
			traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, unobserveChild, observer, void 0, void 0);
			for (var i = observers = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				pending.fragmentInstance === this && pending.observer === observer ? observer.unobserve(pending.instance) : pendingIntersectionUnobserves[observers++] = pending;
			}
			pendingIntersectionUnobserves.length = observers;
		}
	};
	function unobserveChild(child, observer) {
		if (6 === child.tag) return !1;
		child = getInstanceFromHostFiber(child);
		observer.unobserve(child);
		return !1;
	}
	var pendingIntersectionUnobserves = [], intersectionUnobserveScheduled = !1;
	function schedulePendingIntersectionUnobserve(fragmentInstance, observer, instance) {
		pendingIntersectionUnobserves.push({
			fragmentInstance,
			observer,
			instance
		});
		intersectionUnobserveScheduled || (intersectionUnobserveScheduled = !0, requestPostPaintCallback(function() {
			intersectionUnobserveScheduled = !1;
			var pending = pendingIntersectionUnobserves;
			pendingIntersectionUnobserves = [];
			for (var i = 0; i < pending.length; i++) {
				var item = pending[i];
				item.observer.unobserve(item.instance);
			}
		}));
	}
	FragmentInstance.prototype.getClientRects = function() {
		var rects = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectClientRects, rects, void 0, void 0);
		return rects;
	};
	function collectClientRects(child, rects) {
		if (6 === child.tag) {
			child = child.stateNode;
			var range = child.ownerDocument.createRange();
			range.selectNodeContents(child);
			rects.push.apply(rects, range.getClientRects());
		} else child = getInstanceFromHostFiber(child), rects.push.apply(rects, child.getClientRects());
		return !1;
	}
	FragmentInstance.prototype.getRootNode = function(getRootNodeOptions) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		return null === parentHostFiber ? this : getInstanceFromHostFiber(parentHostFiber).getRootNode(getRootNodeOptions);
	};
	FragmentInstance.prototype.compareDocumentPosition = function(otherNode) {
		var parentHostFiber = getFragmentParentInstanceOrContainerFiber(this._fragmentFiber);
		if (null === parentHostFiber) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var parentHostInstance = getInstanceFromHostFiber(parentHostFiber);
		if (0 === children.length) {
			children = parentHostInstance;
			if (fiberIsPortaledIntoHost(this._fragmentFiber)) {
				a: {
					for (parentHostFiber = this._fragmentFiber.return; null !== parentHostFiber;) {
						if (4 === parentHostFiber.tag) {
							parentHostFiber = parentHostFiber.stateNode.containerInfo;
							break a;
						}
						if (3 === parentHostFiber.tag || 5 === parentHostFiber.tag || 27 === parentHostFiber.tag) break;
						parentHostFiber = parentHostFiber.return;
					}
					parentHostFiber = null;
				}
				null != parentHostFiber && (children = parentHostFiber);
			}
			parentHostFiber = this._fragmentFiber;
			var result = parentHostInstance = children.compareDocumentPosition(otherNode);
			children === otherNode ? result = Node.DOCUMENT_POSITION_CONTAINS : parentHostInstance & Node.DOCUMENT_POSITION_CONTAINED_BY && (children = getFragmentInstanceOrTextInstanceSiblings(parentHostFiber)[1], null === children ? result = Node.DOCUMENT_POSITION_PRECEDING : (otherNode = getInstanceFromHostFiber(children).compareDocumentPosition(otherNode), result = 0 === otherNode || otherNode & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING));
			return result |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		parentHostFiber = getInstanceFromHostFiber(children[0]);
		result = getInstanceFromHostFiber(children[children.length - 1]);
		var parentHostInstanceFromDOM = fiberIsPortaledIntoHost(this._fragmentFiber) ? parentHostFiber.parentElement : parentHostInstance;
		if (null == parentHostInstanceFromDOM) return Node.DOCUMENT_POSITION_DISCONNECTED;
		parentHostInstance = parentHostInstanceFromDOM.compareDocumentPosition(parentHostFiber) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		parentHostInstanceFromDOM = parentHostInstanceFromDOM.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var firstResult = parentHostFiber.compareDocumentPosition(otherNode), lastResult = result.compareDocumentPosition(otherNode), otherNodeIsWithinFirstOrLastChild = firstResult & Node.DOCUMENT_POSITION_CONTAINED_BY || lastResult & Node.DOCUMENT_POSITION_CONTAINED_BY;
		lastResult = parentHostInstance && parentHostInstanceFromDOM && firstResult & Node.DOCUMENT_POSITION_FOLLOWING && lastResult & Node.DOCUMENT_POSITION_PRECEDING;
		parentHostFiber = parentHostInstance && parentHostFiber === otherNode || parentHostInstanceFromDOM && result === otherNode || otherNodeIsWithinFirstOrLastChild || lastResult ? Node.DOCUMENT_POSITION_CONTAINED_BY : !parentHostInstance && parentHostFiber === otherNode || !parentHostInstanceFromDOM && result === otherNode ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : firstResult;
		return parentHostFiber & Node.DOCUMENT_POSITION_DISCONNECTED || parentHostFiber & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || validateDocumentPositionWithFiberTree(parentHostFiber, this._fragmentFiber, children[0], children[children.length - 1], otherNode) ? parentHostFiber : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function validateDocumentPositionWithFiberTree(documentPosition, fragmentFiber, precedingBoundaryFiber, followingBoundaryFiber, otherNode) {
		var otherFiber = getClosestInstanceFromNode(otherNode);
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (precedingBoundaryFiber = !!otherFiber) a: {
				for (; null !== otherFiber;) {
					if (7 === otherFiber.tag && (otherFiber === fragmentFiber || otherFiber.alternate === fragmentFiber)) {
						precedingBoundaryFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				precedingBoundaryFiber = !1;
			}
			return precedingBoundaryFiber;
		}
		if (documentPosition & Node.DOCUMENT_POSITION_CONTAINS) {
			if (null === otherFiber) return otherFiber = otherNode.ownerDocument, otherNode === otherFiber || otherNode === otherFiber.documentElement || otherNode === otherFiber.body;
			a: {
				otherFiber = fragmentFiber;
				for (fragmentFiber = getFragmentParentInstanceOrContainerFiber(fragmentFiber); null !== otherFiber;) {
					if (!(5 !== otherFiber.tag && 3 !== otherFiber.tag && 27 !== otherFiber.tag || otherFiber !== fragmentFiber && otherFiber.alternate !== fragmentFiber)) {
						otherFiber = !0;
						break a;
					}
					otherFiber = otherFiber.return;
				}
				otherFiber = !1;
			}
			return otherFiber;
		}
		return documentPosition & Node.DOCUMENT_POSITION_PRECEDING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === precedingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(precedingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberPrecedingCheck, otherFiber, precedingBoundaryFiber), otherFiber = searchTarget, searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : documentPosition & Node.DOCUMENT_POSITION_FOLLOWING ? ((fragmentFiber = !!otherFiber) && !(fragmentFiber = otherFiber === followingBoundaryFiber) && (fragmentFiber = getLowestCommonAncestor(followingBoundaryFiber, otherFiber, getParentForFragmentAncestors), null === fragmentFiber ? fragmentFiber = !1 : (traverseVisibleInstancesAndTextInstances(fragmentFiber, !0, isFiberFollowingCheck, otherFiber, followingBoundaryFiber), otherFiber = searchTarget, searchBoundary = searchTarget = null, fragmentFiber = null !== otherFiber)), fragmentFiber) : !1;
	}
	function scrollTextNodeIntoView(textNode, resolvedAlignToTop) {
		var range = textNode.ownerDocument.createRange();
		range.selectNodeContents(textNode);
		textNode = range.getBoundingClientRect();
		window.scrollTo(window.scrollX + textNode.left, resolvedAlignToTop ? window.scrollY + textNode.top : window.scrollY + textNode.bottom - window.innerHeight);
	}
	FragmentInstance.prototype.scrollIntoView = function(alignToTop) {
		if ("object" === typeof alignToTop) throw Error(formatProdErrorMessage(566));
		var children = [];
		traverseVisibleInstancesAndTextInstances(this._fragmentFiber.child, !1, collectChildren, children, void 0, void 0);
		var resolvedAlignToTop = !1 !== alignToTop;
		if (0 === children.length) {
			var hostSiblings = getFragmentInstanceOrTextInstanceSiblings(this._fragmentFiber);
			hostSiblings = resolvedAlignToTop ? hostSiblings[1] || hostSiblings[0] || getFragmentParentInstanceOrContainerFiber(this._fragmentFiber) : hostSiblings[0] || hostSiblings[1];
			if (null === hostSiblings) return;
			if (6 === hostSiblings.tag) {
				alignToTop = getInstanceFromHostFiber(hostSiblings);
				scrollTextNodeIntoView(alignToTop, resolvedAlignToTop);
				return;
			}
			hostSiblings = getInstanceFromHostFiber(hostSiblings);
			if (9 !== hostSiblings.nodeType) {
				if (11 === hostSiblings.nodeType) {
					resolvedAlignToTop = "host" in hostSiblings ? hostSiblings.host : null;
					null !== resolvedAlignToTop && resolvedAlignToTop.scrollIntoView(alignToTop);
					return;
				}
				hostSiblings.scrollIntoView(alignToTop);
			}
		}
		for (hostSiblings = resolvedAlignToTop ? children.length - 1 : 0; hostSiblings !== (resolvedAlignToTop ? -1 : children.length);) {
			var child = children[hostSiblings];
			6 === child.tag ? (child = getInstanceFromHostFiber(child), scrollTextNodeIntoView(child, resolvedAlignToTop)) : getInstanceFromHostFiber(child).scrollIntoView(alignToTop);
			hostSiblings += resolvedAlignToTop ? -1 : 1;
		}
	};
	function addFragmentHandleToFiber(child, fragmentInstance) {
		child = getInstanceFromHostFiber(child);
		addFragmentHandleToInstance(child, fragmentInstance);
		return !1;
	}
	function addFragmentHandleToInstance(instance, fragmentInstance) {
		instance.reactFragments ??= /* @__PURE__ */ new Set();
		instance.reactFragments.add(fragmentInstance);
	}
	function commitNewChildToFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i$jscomp$0 = 0; i$jscomp$0 < eventListeners.length; i$jscomp$0++) {
			var _eventListeners$i3 = eventListeners[i$jscomp$0];
			childInstance.addEventListener(_eventListeners$i3.type, _eventListeners$i3.attachedListener, getAttachOptions(_eventListeners$i3.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			for (var writeIdx = 0, i = 0; i < pendingIntersectionUnobserves.length; i++) {
				var pending = pendingIntersectionUnobserves[i];
				if (pending.fragmentInstance !== fragmentInstance || pending.observer !== observer || pending.instance !== childInstance) pendingIntersectionUnobserves[writeIdx++] = pending;
			}
			pendingIntersectionUnobserves.length = writeIdx;
			observer.observe(childInstance);
		}), addFragmentHandleToInstance(childInstance, fragmentInstance));
	}
	function deleteChildFromFragmentInstance(childInstance, fragmentInstance) {
		var eventListeners = fragmentInstance._eventListeners;
		if (null !== eventListeners) for (var i = 0; i < eventListeners.length; i++) {
			var _eventListeners$i4 = eventListeners[i];
			childInstance.removeEventListener(_eventListeners$i4.type, _eventListeners$i4.attachedListener, getAttachOptions(_eventListeners$i4.optionsOrUseCapture));
		}
		3 !== childInstance.nodeType && (eventListeners = fragmentInstance._observers, null !== eventListeners && eventListeners.forEach(function(observer) {
			"string" === typeof observer.rootMargin ? schedulePendingIntersectionUnobserve(fragmentInstance, observer, childInstance) : observer.unobserve(childInstance);
		}), null != childInstance.reactFragments && childInstance.reactFragments.delete(fragmentInstance));
	}
	function clearContainerSparingly(container) {
		var nextNode = container.firstChild;
		nextNode && 10 === nextNode.nodeType && (nextNode = nextNode.nextSibling);
		for (; nextNode;) {
			var node = nextNode;
			nextNode = nextNode.nextSibling;
			switch (node.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					clearContainerSparingly(node);
					detachDeletedInstance(node);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if ("stylesheet" === node.rel.toLowerCase()) continue;
			}
			container.removeChild(node);
		}
	}
	function canHydrateInstance(instance, type, props, inRootOrSingleton) {
		for (; 1 === instance.nodeType;) {
			var anyProps = props;
			if (instance.nodeName.toLowerCase() !== type.toLowerCase()) {
				if (!inRootOrSingleton && ("INPUT" !== instance.nodeName || "hidden" !== instance.type)) break;
			} else if (!inRootOrSingleton) if ("input" === type && "hidden" === instance.type) {
				var name = null == anyProps.name ? null : "" + anyProps.name;
				if ("hidden" === anyProps.type && instance.getAttribute("name") === name) return instance;
			} else return instance;
			else if (!instance[internalHoistableMarker]) switch (type) {
				case "meta":
					if (!instance.hasAttribute("itemprop")) break;
					return instance;
				case "link":
					name = instance.getAttribute("rel");
					if ("stylesheet" === name && instance.hasAttribute("data-precedence")) break;
					else if (name !== anyProps.rel || instance.getAttribute("href") !== (null == anyProps.href || "" === anyProps.href ? null : anyProps.href) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin) || instance.getAttribute("title") !== (null == anyProps.title ? null : anyProps.title)) break;
					return instance;
				case "style":
					if (instance.hasAttribute("data-precedence")) break;
					return instance;
				case "script":
					name = instance.getAttribute("src");
					if ((name !== (null == anyProps.src ? null : anyProps.src) || instance.getAttribute("type") !== (null == anyProps.type ? null : anyProps.type) || instance.getAttribute("crossorigin") !== (null == anyProps.crossOrigin ? null : anyProps.crossOrigin)) && name && instance.hasAttribute("async") && !instance.hasAttribute("itemprop")) break;
					return instance;
				default: return instance;
			}
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) break;
		}
		return null;
	}
	function canHydrateTextInstance(instance, text, inRootOrSingleton) {
		if ("" === text) return null;
		for (; 3 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function canHydrateHydrationBoundary(instance, inRootOrSingleton) {
		for (; 8 !== instance.nodeType;) {
			if ((1 !== instance.nodeType || "INPUT" !== instance.nodeName || "hidden" !== instance.type) && !inRootOrSingleton) return null;
			instance = getNextHydratable(instance.nextSibling);
			if (null === instance) return null;
		}
		return instance;
	}
	function isSuspenseInstancePending(instance) {
		return "$?" === instance.data || "$~" === instance.data;
	}
	function isSuspenseInstanceFallback(instance) {
		return "$!" === instance.data || "$?" === instance.data && "loading" !== instance.ownerDocument.readyState;
	}
	function registerSuspenseInstanceRetry(instance, callback) {
		var ownerDocument = instance.ownerDocument;
		if ("$~" === instance.data) instance._reactRetry = callback;
		else if ("$?" !== instance.data || "loading" !== ownerDocument.readyState) callback();
		else {
			var listener = function() {
				callback();
				ownerDocument.removeEventListener("DOMContentLoaded", listener);
			};
			ownerDocument.addEventListener("DOMContentLoaded", listener);
			instance._reactRetry = listener;
		}
	}
	function getNextHydratable(node) {
		for (; null != node; node = node.nextSibling) {
			var nodeType = node.nodeType;
			if (1 === nodeType || 3 === nodeType) break;
			if (8 === nodeType) {
				nodeType = node.data;
				if ("$" === nodeType || "$!" === nodeType || "$?" === nodeType || "$~" === nodeType || "&" === nodeType || "F!" === nodeType || "F" === nodeType) break;
				if ("/$" === nodeType || "/&" === nodeType) return null;
			}
		}
		return node;
	}
	var previousHydratableOnEnteringScopedSingleton = null;
	function getNextHydratableInstanceAfterHydrationBoundary(hydrationInstance) {
		hydrationInstance = hydrationInstance.nextSibling;
		for (var depth = 0; hydrationInstance;) {
			if (8 === hydrationInstance.nodeType) {
				var data = hydrationInstance.data;
				if ("/$" === data || "/&" === data) {
					if (0 === depth) return getNextHydratable(hydrationInstance.nextSibling);
					depth--;
				} else "$" !== data && "$!" !== data && "$?" !== data && "$~" !== data && "&" !== data || depth++;
			}
			hydrationInstance = hydrationInstance.nextSibling;
		}
		return null;
	}
	function getParentHydrationBoundary(targetInstance) {
		targetInstance = targetInstance.previousSibling;
		for (var depth = 0; targetInstance;) {
			if (8 === targetInstance.nodeType) {
				var data = targetInstance.data;
				if ("$" === data || "$!" === data || "$?" === data || "$~" === data || "&" === data) {
					if (0 === depth) return targetInstance;
					depth--;
				} else "/$" !== data && "/&" !== data || depth++;
			}
			targetInstance = targetInstance.previousSibling;
		}
		return null;
	}
	function setFocusIfFocusable(node, focusOptions) {
		function handleFocus() {
			didFocus = !0;
		}
		if (node.ownerDocument.activeElement === node) return !0;
		var didFocus = !1;
		try {
			node.ownerDocument.addEventListener("focus", handleFocus, !0), (node.focus || HTMLElement.prototype.focus).call(node, focusOptions);
		} finally {
			node.ownerDocument.removeEventListener("focus", handleFocus, !0);
		}
		return didFocus;
	}
	function requestPostPaintCallback(callback) {
		localRequestAnimationFrame(function() {
			localRequestAnimationFrame(function(time) {
				return callback(time);
			});
		});
	}
	function resolveSingletonInstance(type, props, rootContainerInstance) {
		props = getOwnerDocumentFromRootContainer(rootContainerInstance);
		switch (type) {
			case "html":
				type = props.documentElement;
				if (!type) throw Error(formatProdErrorMessage(452));
				return type;
			case "head":
				type = props.head;
				if (!type) throw Error(formatProdErrorMessage(453));
				return type;
			case "body":
				type = props.body;
				if (!type) throw Error(formatProdErrorMessage(454));
				return type;
			default: throw Error(formatProdErrorMessage(451));
		}
	}
	function releaseSingletonInstance(instance, type, props) {
		for (var propKey in props) {
			var propValue = props[propKey];
			props.hasOwnProperty(propKey) && null != propValue && setProp(instance, type, propKey, null, emptyProps, propValue);
		}
		null != props.dangerouslySetInnerHTML && (instance.textContent = "");
		instance.onclick === noop$1 && (instance.onclick = null);
		detachDeletedInstance(instance);
	}
	function clearSingletonPreambleContribution(instance) {
		for (var attributes = instance.attributes; attributes.length;) instance.removeAttributeNode(attributes[0]);
		detachDeletedInstance(instance);
	}
	var preloadPropsMap = /* @__PURE__ */ new Map(), preconnectsSet = /* @__PURE__ */ new Set();
	function getHoistableRoot(container) {
		if ("function" === typeof container.getRootNode) {
			var rootNode = container.getRootNode();
			if (9 === rootNode.nodeType || 11 === rootNode.nodeType) return rootNode;
		}
		return 9 === container.nodeType ? container : container.ownerDocument;
	}
	var previousDispatcher = ReactDOMSharedInternals.d;
	ReactDOMSharedInternals.d = {
		f: flushSyncWork,
		r: requestFormReset,
		D: prefetchDNS,
		C: preconnect,
		L: preload,
		m: preloadModule,
		X: preinitScript,
		S: preinitStyle,
		M: preinitModuleScript
	};
	function flushSyncWork() {
		var previousWasRendering = previousDispatcher.f(), wasRendering = flushSyncWork$1();
		return previousWasRendering || wasRendering;
	}
	function requestFormReset(form) {
		var formInst = getInstanceFromNode(form);
		null !== formInst && 5 === formInst.tag && "form" === formInst.type ? requestFormReset$1(formInst) : previousDispatcher.r(form);
	}
	var globalDocument = "undefined" === typeof document ? null : document;
	function preconnectAs(rel, href, crossOrigin) {
		var ownerDocument = globalDocument;
		if (ownerDocument && "string" === typeof href && href) {
			var limitedEscapedHref = escapeSelectorAttributeValueInsideDoubleQuotes(href);
			limitedEscapedHref = "link[rel=\"" + rel + "\"][href=\"" + limitedEscapedHref + "\"]";
			"string" === typeof crossOrigin && (limitedEscapedHref += "[crossorigin=\"" + crossOrigin + "\"]");
			preconnectsSet.has(limitedEscapedHref) || (preconnectsSet.add(limitedEscapedHref), rel = {
				rel,
				crossOrigin,
				href
			}, null === ownerDocument.querySelector(limitedEscapedHref) && (href = ownerDocument.createElement("link"), setInitialProperties(href, "link", rel), markNodeAsHoistable(href), ownerDocument.head.appendChild(href)));
		}
	}
	function prefetchDNS(href) {
		previousDispatcher.D(href);
		preconnectAs("dns-prefetch", href, null);
	}
	function preconnect(href, crossOrigin) {
		previousDispatcher.C(href, crossOrigin);
		preconnectAs("preconnect", href, crossOrigin);
	}
	function preload(href, as, options) {
		previousDispatcher.L(href, as, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href && as) {
			var preloadSelector = "link[rel=\"preload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"]";
			"image" === as ? options && options.imageSrcSet ? (preloadSelector += "[imagesrcset=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSrcSet) + "\"]", "string" === typeof options.imageSizes && (preloadSelector += "[imagesizes=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(options.imageSizes) + "\"]")) : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]" : preloadSelector += "[href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]";
			var key = preloadSelector;
			switch (as) {
				case "style":
					key = getStyleKey(href);
					break;
				case "script": key = getScriptKey(href);
			}
			if (!(preloadPropsMap.has(key) || (href = assign({
				rel: "preload",
				href: "image" === as && options && options.imageSrcSet ? void 0 : href,
				as
			}, options), preloadPropsMap.set(key, href), null !== ownerDocument.querySelector(preloadSelector) || "style" === as && ownerDocument.querySelector(getStylesheetSelectorFromKey(key)) || "script" === as && ownerDocument.querySelector(getScriptSelectorFromKey(key))))) {
				var instance = ownerDocument.createElement("link");
				setInitialProperties(instance, "link", href);
				"style" === as && (instance[internalLoadPendingKey] = !0, instance.onload = instance.onerror = function() {
					clearPendingLoadOnNode(instance);
				});
				markNodeAsHoistable(instance);
				ownerDocument.head.appendChild(instance);
			}
		}
	}
	function preloadModule(href, options) {
		previousDispatcher.m(href, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var as = options && "string" === typeof options.as ? options.as : "script", preloadSelector = "link[rel=\"modulepreload\"][as=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(as) + "\"][href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"]", key = preloadSelector;
			switch (as) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": key = getScriptKey(href);
			}
			if (!preloadPropsMap.has(key) && (href = assign({
				rel: "modulepreload",
				href
			}, options), preloadPropsMap.set(key, href), null === ownerDocument.querySelector(preloadSelector))) {
				switch (as) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (ownerDocument.querySelector(getScriptSelectorFromKey(key))) return;
				}
				as = ownerDocument.createElement("link");
				setInitialProperties(as, "link", href);
				markNodeAsHoistable(as);
				ownerDocument.head.appendChild(as);
			}
		}
	}
	function preinitStyle(href, precedence, options) {
		previousDispatcher.S(href, precedence, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && href) {
			var styles = getResourcesFromRoot(ownerDocument).hoistableStyles, key = getStyleKey(href);
			precedence = precedence || "default";
			var resource = styles.get(key);
			if (!resource) {
				var state = {
					loading: 0,
					preload: null
				};
				if (resource = ownerDocument.querySelector(getStylesheetSelectorFromKey(key))) state.loading = 5;
				else {
					href = assign({
						rel: "stylesheet",
						href,
						"data-precedence": precedence
					}, options);
					(options = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(href, options);
					var link = resource = ownerDocument.createElement("link");
					markNodeAsHoistable(link);
					setInitialProperties(link, "link", href);
					link._p = new Promise(function(resolve, reject) {
						link.onload = resolve;
						link.onerror = reject;
					});
					link.addEventListener("load", function() {
						state.loading |= 1;
					});
					link.addEventListener("error", function() {
						state.loading |= 2;
					});
					state.loading |= 4;
					insertStylesheet(resource, precedence, ownerDocument);
				}
				resource = {
					type: "stylesheet",
					instance: resource,
					count: 1,
					state
				};
				styles.set(key, resource);
			}
		}
	}
	function preinitScript(src, options) {
		previousDispatcher.X(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function preinitModuleScript(src, options) {
		previousDispatcher.M(src, options);
		var ownerDocument = globalDocument;
		if (ownerDocument && src) {
			var scripts = getResourcesFromRoot(ownerDocument).hoistableScripts, key = getScriptKey(src), resource = scripts.get(key);
			resource || (resource = ownerDocument.querySelector(getScriptSelectorFromKey(key)), resource || (src = assign({
				src,
				async: !0,
				type: "module"
			}, options), (options = preloadPropsMap.get(key)) && adoptPreloadPropsForScript(src, options), resource = ownerDocument.createElement("script"), markNodeAsHoistable(resource), setInitialProperties(resource, "link", src), ownerDocument.head.appendChild(resource)), resource = {
				type: "script",
				instance: resource,
				count: 1,
				state: null
			}, scripts.set(key, resource));
		}
	}
	function getResource(type, currentProps, pendingProps, currentResource) {
		var JSCompiler_inline_result = (JSCompiler_inline_result = rootInstanceStackCursor.current) ? getHoistableRoot(JSCompiler_inline_result) : null;
		if (!JSCompiler_inline_result) throw Error(formatProdErrorMessage(446));
		switch (type) {
			case "meta":
			case "title": return null;
			case "style": return "string" === typeof pendingProps.precedence && "string" === typeof pendingProps.href ? (pendingProps = getStyleKey(pendingProps.href), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if ("stylesheet" === pendingProps.rel && "string" === typeof pendingProps.href && "string" === typeof pendingProps.precedence) {
					type = getStyleKey(pendingProps.href);
					var styles$268 = getResourcesFromRoot(JSCompiler_inline_result).hoistableStyles, resource$269 = styles$268.get(type);
					resource$269 || (JSCompiler_inline_result = JSCompiler_inline_result.ownerDocument || JSCompiler_inline_result, resource$269 = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, styles$268.set(type, resource$269), (styles$268 = JSCompiler_inline_result.querySelector(getStylesheetSelectorFromKey(type))) ? styles$268._p || (resource$269.instance = styles$268, resource$269.state.loading = 5) : (styles$268 = preloadPropsMap.get(type), styles$268 || (styles$268 = {
						rel: "preload",
						as: "style",
						href: pendingProps.href,
						crossOrigin: pendingProps.crossOrigin,
						integrity: pendingProps.integrity,
						media: pendingProps.media,
						hrefLang: pendingProps.hrefLang,
						referrerPolicy: pendingProps.referrerPolicy
					}, preloadPropsMap.set(type, styles$268)), preloadStylesheet(JSCompiler_inline_result, type, styles$268, resource$269.state)));
					if (currentProps && null === currentResource) throw Error(formatProdErrorMessage(528, ""));
					return resource$269;
				}
				if (currentProps && null !== currentResource) throw Error(formatProdErrorMessage(529, ""));
				return null;
			case "script": return currentProps = pendingProps.async, pendingProps = pendingProps.src, "string" === typeof pendingProps && currentProps && "function" !== typeof currentProps && "symbol" !== typeof currentProps ? (pendingProps = getScriptKey(pendingProps), currentProps = getResourcesFromRoot(JSCompiler_inline_result).hoistableScripts, currentResource = currentProps.get(pendingProps), currentResource || (currentResource = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, currentProps.set(pendingProps, currentResource)), currentResource) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(formatProdErrorMessage(444, type));
		}
	}
	function getStyleKey(href) {
		return "href=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(href) + "\"";
	}
	function getStylesheetSelectorFromKey(key) {
		return "link[rel=\"stylesheet\"][" + key + "]";
	}
	function stylesheetPropsFromRawProps(rawProps) {
		return assign({}, rawProps, {
			"data-precedence": rawProps.precedence,
			precedence: null
		});
	}
	function preloadStylesheet(ownerDocument, key, preloadProps, state) {
		if (key = ownerDocument.querySelector("link[rel=\"preload\"][as=\"style\"][" + key + "]")) {
			if (!0 !== key[internalLoadPendingKey]) {
				state.loading = 1;
				return;
			}
		} else key = ownerDocument.createElement("link"), key[internalLoadPendingKey] = !0, key.onload = key.onerror = clearPendingLoadOnNode.bind(null, key), setInitialProperties(key, "link", preloadProps), markNodeAsHoistable(key), ownerDocument.head.appendChild(key);
		state.preload = key;
		key.addEventListener("load", function() {
			return state.loading |= 1;
		});
		key.addEventListener("error", function() {
			return state.loading |= 2;
		});
	}
	function getScriptKey(src) {
		return "[src=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(src) + "\"]";
	}
	function getScriptSelectorFromKey(key) {
		return "script[async]" + key;
	}
	function acquireResource(hoistableRoot, resource, props) {
		resource.count++;
		if (null === resource.instance) switch (resource.type) {
			case "style":
				var instance = hoistableRoot.querySelector("style[data-href~=\"" + escapeSelectorAttributeValueInsideDoubleQuotes(props.href) + "\"]");
				if (instance) return resource.instance = instance, markNodeAsHoistable(instance), instance;
				var styleProps = assign({}, props, {
					"data-href": props.href,
					"data-precedence": props.precedence,
					href: null,
					precedence: null
				});
				instance = (hoistableRoot.ownerDocument || hoistableRoot).createElement("style");
				markNodeAsHoistable(instance);
				setInitialProperties(instance, "style", styleProps);
				insertStylesheet(instance, props.precedence, hoistableRoot);
				return resource.instance = instance;
			case "stylesheet":
				styleProps = getStyleKey(props.href);
				var instance$274 = hoistableRoot.querySelector(getStylesheetSelectorFromKey(styleProps));
				if (instance$274) return resource.state.loading |= 4, resource.instance = instance$274, markNodeAsHoistable(instance$274), instance$274;
				instance = stylesheetPropsFromRawProps(props);
				(styleProps = preloadPropsMap.get(styleProps)) && adoptPreloadPropsForStylesheet(instance, styleProps);
				instance$274 = (hoistableRoot.ownerDocument || hoistableRoot).createElement("link");
				markNodeAsHoistable(instance$274);
				var linkInstance = instance$274;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance$274, "link", instance);
				resource.state.loading |= 4;
				insertStylesheet(instance$274, props.precedence, hoistableRoot);
				return resource.instance = instance$274;
			case "script":
				instance$274 = getScriptKey(props.src);
				if (styleProps = hoistableRoot.querySelector(getScriptSelectorFromKey(instance$274))) return resource.instance = styleProps, markNodeAsHoistable(styleProps), styleProps;
				instance = props;
				if (styleProps = preloadPropsMap.get(instance$274)) instance = assign({}, props), adoptPreloadPropsForScript(instance, styleProps);
				hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
				styleProps = hoistableRoot.createElement("script");
				markNodeAsHoistable(styleProps);
				setInitialProperties(styleProps, "link", instance);
				hoistableRoot.head.appendChild(styleProps);
				return resource.instance = styleProps;
			case "void": return null;
			default: throw Error(formatProdErrorMessage(443, resource.type));
		}
		else "stylesheet" === resource.type && 0 === (resource.state.loading & 4) && (instance = resource.instance, resource.state.loading |= 4, insertStylesheet(instance, props.precedence, hoistableRoot));
		return resource.instance;
	}
	function insertStylesheet(instance, precedence, root) {
		for (var nodes = root.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), last = nodes.length ? nodes[nodes.length - 1] : null, prior = last, i = 0; i < nodes.length; i++) {
			var node = nodes[i];
			if (node.dataset.precedence === precedence) prior = node;
			else if (prior !== last) break;
		}
		prior ? prior.parentNode.insertBefore(instance, prior.nextSibling) : (precedence = 9 === root.nodeType ? root.head : root, precedence.insertBefore(instance, precedence.firstChild));
	}
	function adoptPreloadPropsForStylesheet(stylesheetProps, preloadProps) {
		stylesheetProps.crossOrigin ??= preloadProps.crossOrigin;
		stylesheetProps.referrerPolicy ??= preloadProps.referrerPolicy;
		stylesheetProps.title ??= preloadProps.title;
	}
	function adoptPreloadPropsForScript(scriptProps, preloadProps) {
		scriptProps.crossOrigin ??= preloadProps.crossOrigin;
		scriptProps.referrerPolicy ??= preloadProps.referrerPolicy;
		scriptProps.integrity ??= preloadProps.integrity;
	}
	var tagCaches = null;
	function getHydratableHoistableCache(type, keyAttribute, ownerDocument) {
		if (null === tagCaches) {
			var cache = /* @__PURE__ */ new Map();
			var caches = tagCaches = /* @__PURE__ */ new Map();
			caches.set(ownerDocument, cache);
		} else caches = tagCaches, cache = caches.get(ownerDocument), cache || (cache = /* @__PURE__ */ new Map(), caches.set(ownerDocument, cache));
		if (cache.has(type)) return cache;
		cache.set(type, null);
		ownerDocument = ownerDocument.getElementsByTagName(type);
		for (caches = 0; caches < ownerDocument.length; caches++) {
			var node = ownerDocument[caches];
			if (!(node[internalHoistableMarker] || node[internalInstanceKey] || "link" === type && "stylesheet" === node.getAttribute("rel")) && "http://www.w3.org/2000/svg" !== node.namespaceURI) {
				var nodeKey = node.getAttribute(keyAttribute) || "";
				nodeKey = type + nodeKey;
				var existing = cache.get(nodeKey);
				existing ? existing.push(node) : cache.set(nodeKey, [node]);
			}
		}
		return cache;
	}
	function mountHoistable(hoistableRoot, type, instance) {
		hoistableRoot = hoistableRoot.ownerDocument || hoistableRoot;
		hoistableRoot.head.insertBefore(instance, "title" === type ? hoistableRoot.querySelector("head > title") : null);
	}
	function isHostHoistableType(type, props, hostContext) {
		if (1 === hostContext || null != props.itemProp) return !1;
		switch (type) {
			case "meta":
			case "title": return !0;
			case "style":
				if ("string" !== typeof props.precedence || "string" !== typeof props.href || "" === props.href) break;
				return !0;
			case "link":
				if ("string" !== typeof props.rel || "string" !== typeof props.href || "" === props.href || props.onLoad || props.onError) break;
				switch (props.rel) {
					case "stylesheet": return type = props.disabled, "string" === typeof props.precedence && null == type;
					default: return !0;
				}
			case "script": if (props.async && "function" !== typeof props.async && "symbol" !== typeof props.async && !props.onLoad && !props.onError && props.src && "string" === typeof props.src) return !0;
		}
		return !1;
	}
	function maySuspendCommit(type, props) {
		return "img" === type && null != props.src && "" !== props.src && null == props.onLoad && "lazy" !== props.loading;
	}
	function preloadResource(resource) {
		return "stylesheet" === resource.type && 0 === (resource.state.loading & 3) ? !1 : !0;
	}
	function estimateImageBytes(instance) {
		return (instance.width || 100) * (instance.height || 100) * ("number" === typeof devicePixelRatio ? devicePixelRatio : 1) * .25;
	}
	function suspendInstance(state, instance) {
		"function" === typeof instance.decode && (state.imgCount++, instance.complete || (state.imgBytes += estimateImageBytes(instance), state.suspenseyImages.push(instance)), state = onUnsuspendImg.bind(state), instance.decode().then(state, state));
	}
	function suspendResource(state, hoistableRoot, resource, props) {
		if ("stylesheet" === resource.type && ("string" !== typeof props.media || !1 !== matchMedia(props.media).matches) && 0 === (resource.state.loading & 4)) {
			if (null === resource.instance) {
				var key = getStyleKey(props.href), instance = hoistableRoot.querySelector(getStylesheetSelectorFromKey(key));
				if (instance) {
					hoistableRoot = instance._p;
					null !== hoistableRoot && "object" === typeof hoistableRoot && "function" === typeof hoistableRoot.then && (state.count++, state = onUnsuspend.bind(state), hoistableRoot.then(state, state));
					resource.state.loading |= 4;
					resource.instance = instance;
					markNodeAsHoistable(instance);
					return;
				}
				instance = hoistableRoot.ownerDocument || hoistableRoot;
				props = stylesheetPropsFromRawProps(props);
				(key = preloadPropsMap.get(key)) && adoptPreloadPropsForStylesheet(props, key);
				instance = instance.createElement("link");
				markNodeAsHoistable(instance);
				var linkInstance = instance;
				linkInstance._p = new Promise(function(resolve, reject) {
					linkInstance.onload = resolve;
					linkInstance.onerror = reject;
				});
				setInitialProperties(instance, "link", props);
				resource.instance = instance;
			}
			null === state.stylesheets && (state.stylesheets = /* @__PURE__ */ new Map());
			state.stylesheets.set(resource, hoistableRoot);
			(hoistableRoot = resource.state.preload) && 0 === (resource.state.loading & 3) && (state.count++, resource = onUnsuspend.bind(state), hoistableRoot.addEventListener("load", resource), hoistableRoot.addEventListener("error", resource));
		}
	}
	var estimatedBytesWithinLimit = 0;
	function waitForCommitToBeReady(state, timeoutOffset) {
		state.stylesheets && 0 === state.count && insertSuspendedStylesheets(state, state.stylesheets);
		return 0 < state.count || 0 < state.imgCount ? function(commit) {
			var stylesheetTimer = setTimeout(function() {
				state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets);
				if (state.unsuspend) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, 6e4 + timeoutOffset);
			0 < state.imgBytes && 0 === estimatedBytesWithinLimit && (estimatedBytesWithinLimit = 62500 * estimateBandwidth());
			var imgTimer = setTimeout(function() {
				state.waitingForImages = !1;
				if (0 === state.count && (state.stylesheets && insertSuspendedStylesheets(state, state.stylesheets), state.unsuspend)) {
					var unsuspend = state.unsuspend;
					state.unsuspend = null;
					unsuspend();
				}
			}, (state.imgBytes > estimatedBytesWithinLimit ? 50 : 800) + timeoutOffset);
			state.unsuspend = commit;
			return function() {
				state.unsuspend = null;
				clearTimeout(stylesheetTimer);
				clearTimeout(imgTimer);
			};
		} : null;
	}
	function checkIfFullyUnsuspended(state) {
		if (0 === state.count && (0 === state.imgCount || !state.waitingForImages)) {
			if (state.stylesheets) insertSuspendedStylesheets(state, state.stylesheets);
			else if (state.unsuspend) {
				var unsuspend = state.unsuspend;
				state.unsuspend = null;
				unsuspend();
			}
		}
	}
	function onUnsuspend() {
		this.count--;
		checkIfFullyUnsuspended(this);
	}
	function onUnsuspendImg() {
		this.imgCount--;
		checkIfFullyUnsuspended(this);
	}
	var precedencesByRoot = null;
	function insertSuspendedStylesheets(state, resources) {
		state.stylesheets = null;
		null !== state.unsuspend && (state.count++, precedencesByRoot = /* @__PURE__ */ new Map(), resources.forEach(insertStylesheetIntoRoot, state), precedencesByRoot = null, onUnsuspend.call(state));
	}
	function insertStylesheetIntoRoot(root, resource) {
		if (!(resource.state.loading & 4)) {
			var precedences = precedencesByRoot.get(root);
			if (precedences) var last = precedences.get(null);
			else {
				precedences = /* @__PURE__ */ new Map();
				precedencesByRoot.set(root, precedences);
				for (var nodes = root.querySelectorAll("link[data-precedence],style[data-precedence]"), i = 0; i < nodes.length; i++) {
					var node = nodes[i];
					if ("LINK" === node.nodeName || "not all" !== node.getAttribute("media")) precedences.set(node.dataset.precedence, node), last = node;
				}
				last && precedences.set(null, last);
			}
			nodes = resource.instance;
			node = nodes.getAttribute("data-precedence");
			i = precedences.get(node) || last;
			i === last && precedences.set(null, nodes);
			precedences.set(node, nodes);
			this.count++;
			last = onUnsuspend.bind(this);
			nodes.addEventListener("load", last);
			nodes.addEventListener("error", last);
			i ? i.parentNode.insertBefore(nodes, i.nextSibling) : (root = 9 === root.nodeType ? root.head : root, root.insertBefore(nodes, root.firstChild));
			resource.state.loading |= 4;
		}
	}
	var HostTransitionContext = {
		$$typeof: REACT_CONTEXT_TYPE,
		Provider: null,
		Consumer: null,
		_currentValue: sharedNotPendingObject,
		_currentValue2: sharedNotPendingObject,
		_threadCount: 0
	};
	function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
		this.tag = 1;
		this.containerInfo = containerInfo;
		this.pingCache = this.current = this.pendingChildren = null;
		this.timeoutHandle = -1;
		this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
		this.callbackPriority = 0;
		this.expirationTimes = createLaneMap(-1);
		this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
		this.entanglements = createLaneMap(0);
		this.hiddenUpdates = createLaneMap(null);
		this.identifierPrefix = identifierPrefix;
		this.onUncaughtError = onUncaughtError;
		this.onCaughtError = onCaughtError;
		this.onRecoverableError = onRecoverableError;
		this.pooledCache = null;
		this.pooledCacheLanes = 0;
		this.formState = formState;
		this.transitionTypes = null;
		this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
		containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
		tag = 1;
		!0 === isStrictMode && (tag |= 24);
		isStrictMode = createFiberImplClass(3, null, null, tag);
		containerInfo.current = isStrictMode;
		isStrictMode.stateNode = containerInfo;
		tag = createCache();
		tag.refCount++;
		containerInfo.pooledCache = tag;
		tag.refCount++;
		isStrictMode.memoizedState = {
			element: initialChildren,
			isDehydrated: hydrate,
			cache: tag
		};
		initializeUpdateQueue(isStrictMode);
		return containerInfo;
	}
	function getContextForSubtree(parentComponent) {
		if (!parentComponent) return emptyContextObject;
		parentComponent = emptyContextObject;
		return parentComponent;
	}
	function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
		parentComponent = getContextForSubtree(parentComponent);
		null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
		container = createUpdate(lane);
		container.payload = { element };
		callback = void 0 === callback ? null : callback;
		null !== callback && (container.callback = callback);
		element = enqueueUpdate(rootFiber, container, lane);
		null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
	}
	function markRetryLaneImpl(fiber, retryLane) {
		fiber = fiber.memoizedState;
		if (null !== fiber && null !== fiber.dehydrated) {
			var a = fiber.retryLane;
			fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
		}
	}
	function markRetryLaneIfNotHydrated(fiber, retryLane) {
		markRetryLaneImpl(fiber, retryLane);
		(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
	}
	function attemptContinuousHydration(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var root = enqueueConcurrentRenderForLane(fiber, 67108864);
			null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
			markRetryLaneIfNotHydrated(fiber, 67108864);
		}
	}
	function attemptHydrationAtCurrentPriority(fiber) {
		if (13 === fiber.tag || 31 === fiber.tag) {
			var lane = requestUpdateLane();
			lane = getBumpedLaneForHydrationByLane(lane);
			var root = enqueueConcurrentRenderForLane(fiber, lane);
			null !== root && scheduleUpdateOnFiber(root, fiber, lane);
			markRetryLaneIfNotHydrated(fiber, lane);
		}
	}
	var _enabled = !0;
	function dispatchDiscreteEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 2, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchContinuousEvent(domEventName, eventSystemFlags, container, nativeEvent) {
		var prevTransition = ReactSharedInternals.T;
		ReactSharedInternals.T = null;
		var previousPriority = ReactDOMSharedInternals.p;
		try {
			ReactDOMSharedInternals.p = 8, dispatchEvent(domEventName, eventSystemFlags, container, nativeEvent);
		} finally {
			ReactDOMSharedInternals.p = previousPriority, ReactSharedInternals.T = prevTransition;
		}
	}
	function dispatchEvent(domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (_enabled) {
			var blockedOn = findInstanceBlockingEvent(nativeEvent);
			if (null === blockedOn) dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer), clearIfContinuousEvent(domEventName, nativeEvent);
			else if (queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)) nativeEvent.stopPropagation();
			else if (clearIfContinuousEvent(domEventName, nativeEvent), eventSystemFlags & 4 && -1 < discreteReplayableEvents.indexOf(domEventName)) {
				for (; null !== blockedOn;) {
					var fiber = getInstanceFromNode(blockedOn);
					if (null !== fiber) switch (fiber.tag) {
						case 3:
							fiber = fiber.stateNode;
							if (fiber.current.memoizedState.isDehydrated) {
								var lanes = getHighestPriorityLanes(fiber.pendingLanes);
								if (0 !== lanes) {
									var root = fiber;
									root.pendingLanes |= 2;
									for (root.entangledLanes |= 2; lanes;) {
										var lane = 1 << 31 - clz32(lanes);
										root.entanglements[1] |= lane;
										lanes &= ~lane;
									}
									ensureRootIsScheduled(fiber);
									0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
								}
							}
							break;
						case 31:
						case 13: root = enqueueConcurrentRenderForLane(fiber, 2), null !== root && scheduleUpdateOnFiber(root, fiber, 2), flushSyncWork$1(), markRetryLaneIfNotHydrated(fiber, 2);
					}
					fiber = findInstanceBlockingEvent(nativeEvent);
					null === fiber && dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, return_targetInst, targetContainer);
					if (fiber === blockedOn) break;
					blockedOn = fiber;
				}
				null !== blockedOn && nativeEvent.stopPropagation();
			} else dispatchEventForPluginEventSystem(domEventName, eventSystemFlags, nativeEvent, null, targetContainer);
		}
	}
	function findInstanceBlockingEvent(nativeEvent) {
		nativeEvent = getEventTarget(nativeEvent);
		return findInstanceBlockingTarget(nativeEvent);
	}
	var return_targetInst = null;
	function findInstanceBlockingTarget(targetNode) {
		return_targetInst = null;
		targetNode = getClosestInstanceFromNode(targetNode);
		if (null !== targetNode) {
			var nearestMounted = getNearestMountedFiber(targetNode);
			if (null === nearestMounted) targetNode = null;
			else {
				var tag = nearestMounted.tag;
				if (13 === tag) {
					targetNode = getSuspenseInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (31 === tag) {
					targetNode = getActivityInstanceFromFiber(nearestMounted);
					if (null !== targetNode) return targetNode;
					targetNode = null;
				} else if (3 === tag) {
					if (nearestMounted.stateNode.current.memoizedState.isDehydrated) return 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					targetNode = null;
				} else nearestMounted !== targetNode && (targetNode = null);
			}
		}
		return_targetInst = targetNode;
		return null;
	}
	function getEventPriority(domEventName) {
		switch (domEventName) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (getCurrentPriorityLevel()) {
				case ImmediatePriority: return 2;
				case UserBlockingPriority: return 8;
				case NormalPriority$1:
				case LowPriority: return 32;
				case IdlePriority: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hasScheduledReplayAttempt = !1, queuedFocus = null, queuedDrag = null, queuedMouse = null, queuedPointers = /* @__PURE__ */ new Map(), queuedPointerCaptures = /* @__PURE__ */ new Map(), queuedExplicitHydrationTargets = [], discreteReplayableEvents = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function clearIfContinuousEvent(domEventName, nativeEvent) {
		switch (domEventName) {
			case "focusin":
			case "focusout":
				queuedFocus = null;
				break;
			case "dragenter":
			case "dragleave":
				queuedDrag = null;
				break;
			case "mouseover":
			case "mouseout":
				queuedMouse = null;
				break;
			case "pointerover":
			case "pointerout":
				queuedPointers.delete(nativeEvent.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": queuedPointerCaptures.delete(nativeEvent.pointerId);
		}
	}
	function accumulateOrCreateContinuousQueuedReplayableEvent(existingQueuedEvent, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		if (null === existingQueuedEvent || existingQueuedEvent.nativeEvent !== nativeEvent) return existingQueuedEvent = {
			blockedOn,
			domEventName,
			eventSystemFlags,
			nativeEvent,
			targetContainers: [targetContainer]
		}, null !== blockedOn && (blockedOn = getInstanceFromNode(blockedOn), null !== blockedOn && attemptContinuousHydration(blockedOn)), existingQueuedEvent;
		existingQueuedEvent.eventSystemFlags |= eventSystemFlags;
		blockedOn = existingQueuedEvent.targetContainers;
		null !== targetContainer && -1 === blockedOn.indexOf(targetContainer) && blockedOn.push(targetContainer);
		return existingQueuedEvent;
	}
	function queueIfContinuousEvent(blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent) {
		switch (domEventName) {
			case "focusin": return queuedFocus = accumulateOrCreateContinuousQueuedReplayableEvent(queuedFocus, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "dragenter": return queuedDrag = accumulateOrCreateContinuousQueuedReplayableEvent(queuedDrag, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "mouseover": return queuedMouse = accumulateOrCreateContinuousQueuedReplayableEvent(queuedMouse, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent), !0;
			case "pointerover":
				var pointerId = nativeEvent.pointerId;
				queuedPointers.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointers.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent));
				return !0;
			case "gotpointercapture": return pointerId = nativeEvent.pointerId, queuedPointerCaptures.set(pointerId, accumulateOrCreateContinuousQueuedReplayableEvent(queuedPointerCaptures.get(pointerId) || null, blockedOn, domEventName, eventSystemFlags, targetContainer, nativeEvent)), !0;
		}
		return !1;
	}
	function attemptExplicitHydrationTarget(queuedTarget) {
		var targetInst = getClosestInstanceFromNode(queuedTarget.target);
		if (null !== targetInst) {
			var nearestMounted = getNearestMountedFiber(targetInst);
			if (null !== nearestMounted) {
				if (targetInst = nearestMounted.tag, 13 === targetInst) {
					if (targetInst = getSuspenseInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (31 === targetInst) {
					if (targetInst = getActivityInstanceFromFiber(nearestMounted), null !== targetInst) {
						queuedTarget.blockedOn = targetInst;
						runWithPriority(queuedTarget.priority, function() {
							attemptHydrationAtCurrentPriority(nearestMounted);
						});
						return;
					}
				} else if (3 === targetInst && nearestMounted.stateNode.current.memoizedState.isDehydrated) {
					queuedTarget.blockedOn = 3 === nearestMounted.tag ? nearestMounted.stateNode.containerInfo : null;
					return;
				}
			}
		}
		queuedTarget.blockedOn = null;
	}
	function attemptReplayContinuousQueuedEvent(queuedEvent) {
		if (null !== queuedEvent.blockedOn) return !1;
		for (var targetContainers = queuedEvent.targetContainers; 0 < targetContainers.length;) {
			var nextBlockedOn = findInstanceBlockingEvent(queuedEvent.nativeEvent);
			if (null === nextBlockedOn) {
				nextBlockedOn = queuedEvent.nativeEvent;
				var nativeEventClone = new nextBlockedOn.constructor(nextBlockedOn.type, nextBlockedOn);
				currentReplayingEvent = nativeEventClone;
				nextBlockedOn.target.dispatchEvent(nativeEventClone);
				currentReplayingEvent = null;
			} else return targetContainers = getInstanceFromNode(nextBlockedOn), null !== targetContainers && attemptContinuousHydration(targetContainers), queuedEvent.blockedOn = nextBlockedOn, !1;
			targetContainers.shift();
		}
		return !0;
	}
	function attemptReplayContinuousQueuedEventInMap(queuedEvent, key, map) {
		attemptReplayContinuousQueuedEvent(queuedEvent) && map.delete(key);
	}
	function replayUnblockedEvents() {
		hasScheduledReplayAttempt = !1;
		null !== queuedFocus && attemptReplayContinuousQueuedEvent(queuedFocus) && (queuedFocus = null);
		null !== queuedDrag && attemptReplayContinuousQueuedEvent(queuedDrag) && (queuedDrag = null);
		null !== queuedMouse && attemptReplayContinuousQueuedEvent(queuedMouse) && (queuedMouse = null);
		queuedPointers.forEach(attemptReplayContinuousQueuedEventInMap);
		queuedPointerCaptures.forEach(attemptReplayContinuousQueuedEventInMap);
	}
	function scheduleCallbackIfUnblocked(queuedEvent, unblocked) {
		queuedEvent.blockedOn === unblocked && (queuedEvent.blockedOn = null, hasScheduledReplayAttempt || (hasScheduledReplayAttempt = !0, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, replayUnblockedEvents)));
	}
	var lastScheduledReplayQueue = null;
	function scheduleReplayQueueIfNeeded(formReplayingQueue) {
		lastScheduledReplayQueue !== formReplayingQueue && (lastScheduledReplayQueue = formReplayingQueue, Scheduler.unstable_scheduleCallback(Scheduler.unstable_NormalPriority, function() {
			lastScheduledReplayQueue === formReplayingQueue && (lastScheduledReplayQueue = null);
			for (var i = 0; i < formReplayingQueue.length; i += 3) {
				var form = formReplayingQueue[i], submitterOrAction = formReplayingQueue[i + 1], formData = formReplayingQueue[i + 2];
				if ("function" !== typeof submitterOrAction) if (null === findInstanceBlockingTarget(submitterOrAction || form)) continue;
				else break;
				var formInst = getInstanceFromNode(form);
				null !== formInst && (formReplayingQueue.splice(i, 3), i -= 3, startHostTransition(formInst, {
					pending: !0,
					data: formData,
					method: form.method,
					action: submitterOrAction
				}, submitterOrAction, formData));
			}
		}));
	}
	function retryIfBlockedOn(unblocked) {
		function unblock(queuedEvent) {
			return scheduleCallbackIfUnblocked(queuedEvent, unblocked);
		}
		null !== queuedFocus && scheduleCallbackIfUnblocked(queuedFocus, unblocked);
		null !== queuedDrag && scheduleCallbackIfUnblocked(queuedDrag, unblocked);
		null !== queuedMouse && scheduleCallbackIfUnblocked(queuedMouse, unblocked);
		queuedPointers.forEach(unblock);
		queuedPointerCaptures.forEach(unblock);
		for (var i = 0; i < queuedExplicitHydrationTargets.length; i++) {
			var queuedTarget = queuedExplicitHydrationTargets[i];
			queuedTarget.blockedOn === unblocked && (queuedTarget.blockedOn = null);
		}
		for (; 0 < queuedExplicitHydrationTargets.length && (i = queuedExplicitHydrationTargets[0], null === i.blockedOn);) attemptExplicitHydrationTarget(i), null === i.blockedOn && queuedExplicitHydrationTargets.shift();
		i = (unblocked.ownerDocument || unblocked).$$reactFormReplay;
		if (null != i) for (queuedTarget = 0; queuedTarget < i.length; queuedTarget += 3) {
			var form = i[queuedTarget], submitterOrAction = i[queuedTarget + 1], formProps = form[internalPropsKey] || null;
			if ("function" === typeof submitterOrAction) formProps || scheduleReplayQueueIfNeeded(i);
			else if (formProps) {
				var action = null;
				if (submitterOrAction && submitterOrAction.hasAttribute("formAction")) {
					if (form = submitterOrAction, formProps = submitterOrAction[internalPropsKey] || null) action = formProps.formAction;
					else if (null !== findInstanceBlockingTarget(form)) continue;
				} else action = formProps.action;
				"function" === typeof action ? i[queuedTarget + 1] = action : (i.splice(queuedTarget, 3), queuedTarget -= 3);
				scheduleReplayQueueIfNeeded(i);
			}
		}
	}
	function defaultOnDefaultTransitionIndicator() {
		function handleNavigate(event) {
			event.canIntercept && "react-transition" === event.info && event.intercept({
				handler: function() {
					return new Promise(function(resolve) {
						return pendingResolve = resolve;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function handleNavigateComplete() {
			null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			isCancelled || setTimeout(startFakeNavigation, 20);
		}
		function startFakeNavigation() {
			if (!isCancelled && !navigation.transition) {
				var currentEntry = navigation.currentEntry;
				currentEntry && null != currentEntry.url && navigation.navigate(currentEntry.url, {
					state: currentEntry.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if ("object" === typeof navigation) {
			var isCancelled = !1, pendingResolve = null;
			navigation.addEventListener("navigate", handleNavigate);
			navigation.addEventListener("navigatesuccess", handleNavigateComplete);
			navigation.addEventListener("navigateerror", handleNavigateComplete);
			setTimeout(startFakeNavigation, 100);
			return function() {
				isCancelled = !0;
				navigation.removeEventListener("navigate", handleNavigate);
				navigation.removeEventListener("navigatesuccess", handleNavigateComplete);
				navigation.removeEventListener("navigateerror", handleNavigateComplete);
				null !== pendingResolve && (pendingResolve(), pendingResolve = null);
			};
		}
	}
	function ReactDOMRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.render = ReactDOMRoot.prototype.render = function(children) {
		var root = this._internalRoot;
		if (null === root) throw Error(formatProdErrorMessage(409));
		updateContainerImpl(root.current, requestUpdateLane(), children, root, null, null);
	};
	ReactDOMHydrationRoot.prototype.unmount = ReactDOMRoot.prototype.unmount = function() {
		var root = this._internalRoot;
		if (null !== root) {
			this._internalRoot = null;
			var container = root.containerInfo;
			updateContainerImpl(root.current, 2, null, root, null, null);
			flushSyncWork$1();
			container[internalContainerInstanceKey] = null;
		}
	};
	function ReactDOMHydrationRoot(internalRoot) {
		this._internalRoot = internalRoot;
	}
	ReactDOMHydrationRoot.prototype.unstable_scheduleHydration = function(target) {
		if (target) {
			var updatePriority = resolveUpdatePriority();
			target = {
				blockedOn: null,
				target,
				priority: updatePriority
			};
			for (var i = 0; i < queuedExplicitHydrationTargets.length && 0 !== updatePriority && updatePriority < queuedExplicitHydrationTargets[i].priority; i++);
			queuedExplicitHydrationTargets.splice(i, 0, target);
			0 === i && attemptExplicitHydrationTarget(target);
		}
	};
	var isomorphicReactPackageVersion$jscomp$inline_2043 = React.version;
	if ("19.3.1" !== isomorphicReactPackageVersion$jscomp$inline_2043) throw Error(formatProdErrorMessage(527, isomorphicReactPackageVersion$jscomp$inline_2043, "19.3.1"));
	ReactDOMSharedInternals.findDOMNode = function(componentOrElement) {
		var fiber = componentOrElement._reactInternals;
		if (void 0 === fiber) {
			if ("function" === typeof componentOrElement.render) throw Error(formatProdErrorMessage(188));
			componentOrElement = Object.keys(componentOrElement).join(",");
			throw Error(formatProdErrorMessage(268, componentOrElement));
		}
		componentOrElement = findCurrentFiberUsingSlowPath(fiber);
		componentOrElement = null !== componentOrElement ? findCurrentHostFiberImpl(componentOrElement) : null;
		componentOrElement = null === componentOrElement ? null : componentOrElement.stateNode;
		return componentOrElement;
	};
	var internals$jscomp$inline_2586 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: ReactSharedInternals,
		reconcilerVersion: "19.3.1"
	};
	if ("undefined" !== typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) {
		var hook$jscomp$inline_2587 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!hook$jscomp$inline_2587.isDisabled && hook$jscomp$inline_2587.supportsFiber) try {
			rendererID = hook$jscomp$inline_2587.inject(internals$jscomp$inline_2586), injectedHook = hook$jscomp$inline_2587;
		} catch (err) {}
	}
	exports.createRoot = function(container, options) {
		if (!isValidContainer(container)) throw Error(formatProdErrorMessage(299));
		var isStrictMode = !1, identifierPrefix = "", onUncaughtError = defaultOnUncaughtError, onCaughtError = defaultOnCaughtError, onRecoverableError = defaultOnRecoverableError;
		null !== options && void 0 !== options && (!0 === options.unstable_strictMode && (isStrictMode = !0), void 0 !== options.identifierPrefix && (identifierPrefix = options.identifierPrefix), void 0 !== options.onUncaughtError && (onUncaughtError = options.onUncaughtError), void 0 !== options.onCaughtError && (onCaughtError = options.onCaughtError), void 0 !== options.onRecoverableError && (onRecoverableError = options.onRecoverableError));
		options = createFiberRoot(container, 1, !1, null, null, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, defaultOnDefaultTransitionIndicator);
		container[internalContainerInstanceKey] = options.current;
		listenToAllSupportedEvents(container);
		return new ReactDOMRoot(options);
	};
}));
// node_modules/react-dom/client.js
var require_client = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	function checkDCE() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE !== "function") return;
		try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(checkDCE);
		} catch (err) {
			console.error(err);
		}
	}
	checkDCE();
	module.exports = require_react_dom_client_production();
}));
// node_modules/lucide-react/dist/esm/shared/src/utils.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var toCamelCase = (string) => string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) => p2 ? p2.toUpperCase() : p1.toLowerCase());
var toPascalCase = (string) => {
	const camelCase = toCamelCase(string);
	return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
	return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var hasA11yProp = (props) => {
	for (const prop in props) if (prop.startsWith("aria-") || prop === "role" || prop === "title") return true;
};
// node_modules/lucide-react/dist/esm/defaultAttributes.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var defaultAttributes = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
};
// node_modules/lucide-react/dist/esm/Icon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var import_react = require_react();
var Icon = import_react.forwardRef(({ color = "currentColor", size = 24, strokeWidth = 2, absoluteStrokeWidth, className = "", children, iconNode, ...rest }, ref) => import_react.createElement("svg", {
	ref,
	...defaultAttributes,
	width: size,
	height: size,
	stroke: color,
	strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
	className: mergeClasses("lucide", className),
	...!children && !hasA11yProp(rest) && { "aria-hidden": "true" },
	...rest
}, [...iconNode.map(([tag, attrs]) => import_react.createElement(tag, attrs)), ...Array.isArray(children) ? children : [children]]));
// node_modules/lucide-react/dist/esm/createLucideIcon.js
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var createLucideIcon = (iconName, iconNode) => {
	const Component = import_react.forwardRef(({ className, ...props }, ref) => import_react.createElement(Icon, {
		ref,
		iconNode,
		className: mergeClasses(`lucide-${toKebabCase(toPascalCase(iconName))}`, `lucide-${iconName}`, className),
		...props
	}));
	Component.displayName = toPascalCase(iconName);
	return Component;
};
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowDown = createLucideIcon("arrow-down", [["path", {
	d: "M12 5v14",
	key: "s699le"
}], ["path", {
	d: "m19 12-7 7-7-7",
	key: "1idqje"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeft = createLucideIcon("arrow-left", [["path", {
	d: "m12 19-7-7 7-7",
	key: "1l729n"
}], ["path", {
	d: "M19 12H5",
	key: "x3x0zl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowRight = createLucideIcon("arrow-right", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "m12 5 7 7-7 7",
	key: "xquz4c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUp = createLucideIcon("arrow-up", [["path", {
	d: "m5 12 7-7 7 7",
	key: "hav0vg"
}], ["path", {
	d: "M12 19V5",
	key: "x0mq9r"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Bookmark = createLucideIcon("bookmark", [["path", {
	d: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z",
	key: "1fy3hk"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CalendarClock = createLucideIcon("calendar-clock", [
	["path", {
		d: "M16 14v2.2l1.6 1",
		key: "fo4ql5"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["path", {
		d: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",
		key: "1osxxc"
	}],
	["path", {
		d: "M3 10h5",
		key: "r794hk"
	}],
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["circle", {
		cx: "16",
		cy: "16",
		r: "6",
		key: "qoo3c4"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Captions = createLucideIcon("captions", [["rect", {
	width: "18",
	height: "14",
	x: "3",
	y: "5",
	rx: "2",
	ry: "2",
	key: "12ruh7"
}], ["path", {
	d: "M7 15h4M15 15h2M7 11h2M13 11h4",
	key: "1ueiar"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Check = createLucideIcon("check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleAlert = createLucideIcon("circle-alert", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "8",
		y2: "12",
		key: "1pkeuh"
	}],
	["line", {
		x1: "12",
		x2: "12.01",
		y1: "16",
		y2: "16",
		key: "4dfq90"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheck = createLucideIcon("circle-check", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CirclePause = createLucideIcon("circle-pause", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["line", {
		x1: "10",
		x2: "10",
		y1: "15",
		y2: "9",
		key: "c1nkhi"
	}],
	["line", {
		x1: "14",
		x2: "14",
		y1: "15",
		y2: "9",
		key: "h65svq"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CirclePlay = createLucideIcon("circle-play", [["path", {
	d: "M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z",
	key: "kmsa83"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Clock = createLucideIcon("clock", [["path", {
	d: "M12 6v6l4 2",
	key: "mmk7yg"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Download = createLucideIcon("download", [
	["path", {
		d: "M12 15V3",
		key: "m9g1x1"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}],
	["path", {
		d: "m7 10 5 5 5-5",
		key: "brsn70"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ExternalLink = createLucideIcon("external-link", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "M10 14 21 3",
		key: "gplh6r"
	}],
	["path", {
		d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
		key: "a6xqqp"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileArchive = createLucideIcon("file-archive", [
	["path", {
		d: "M10 12v-1",
		key: "v7bkov"
	}],
	["path", {
		d: "M10 18v-2",
		key: "1cjy8d"
	}],
	["path", {
		d: "M10 7V6",
		key: "dljcrl"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M15.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v16a2 2 0 0 0 .274 1.01",
		key: "gkbcor"
	}],
	["circle", {
		cx: "10",
		cy: "20",
		r: "2",
		key: "1xzdoj"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileAudio = createLucideIcon("file-audio", [
	["path", {
		d: "M17.5 22h.5a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3",
		key: "rslqgf"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M2 19a2 2 0 1 1 4 0v1a2 2 0 1 1-4 0v-4a6 6 0 0 1 12 0v4a2 2 0 1 1-4 0v-1a2 2 0 1 1 4 0",
		key: "9f7x3i"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileBox = createLucideIcon("file-box", [
	["path", {
		d: "M14.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",
		key: "16lz6z"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M3 13.1a2 2 0 0 0-1 1.76v3.24a2 2 0 0 0 .97 1.78L6 21.7a2 2 0 0 0 2.03.01L11 19.9a2 2 0 0 0 1-1.76V14.9a2 2 0 0 0-.97-1.78L8 11.3a2 2 0 0 0-2.03-.01Z",
		key: "99pj1s"
	}],
	["path", {
		d: "M7 17v5",
		key: "1yj1jh"
	}],
	["path", {
		d: "M11.7 14.2 7 17l-4.7-2.8",
		key: "1yk8tc"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileCode2 = createLucideIcon("file-code-2", [
	["path", {
		d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",
		key: "1pf5j1"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "m5 12-3 3 3 3",
		key: "oke12k"
	}],
	["path", {
		d: "m9 18 3-3-3-3",
		key: "112psh"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileImage = createLucideIcon("file-image", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["circle", {
		cx: "10",
		cy: "12",
		r: "2",
		key: "737tya"
	}],
	["path", {
		d: "m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22",
		key: "wt3hpn"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FilePlay = createLucideIcon("file-play", [
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z",
		key: "1mlx9k"
	}],
	["path", {
		d: "M15.033 13.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56v-4.704a.645.645 0 0 1 .967-.56z",
		key: "1tzo1f"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileText = createLucideIcon("file-text", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M10 9H8",
		key: "b1mrlr"
	}],
	["path", {
		d: "M16 13H8",
		key: "t4e002"
	}],
	["path", {
		d: "M16 17H8",
		key: "z1uh3a"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileUp = createLucideIcon("file-up", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M12 12v6",
		key: "3ahymv"
	}],
	["path", {
		d: "m15 15-3-3-3 3",
		key: "15xj92"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderArchive = createLucideIcon("folder-archive", [
	["circle", {
		cx: "15",
		cy: "19",
		r: "2",
		key: "u2pros"
	}],
	["path", {
		d: "M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1",
		key: "1jj40k"
	}],
	["path", {
		d: "M15 11v-1",
		key: "cntcp"
	}],
	["path", {
		d: "M15 17v-2",
		key: "1279jj"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderOpen = createLucideIcon("folder-open", [["path", {
	d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
	key: "usdka0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Globe = createLucideIcon("globe", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",
		key: "13o1zl"
	}],
	["path", {
		d: "M2 12h20",
		key: "9i4pu4"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var House = createLucideIcon("house", [["path", {
	d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
	key: "5wwlr5"
}], ["path", {
	d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
	key: "r6nss1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Info = createLucideIcon("info", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M12 16v-4",
		key: "1dtifu"
	}],
	["path", {
		d: "M12 8h.01",
		key: "e9boi3"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Languages = createLucideIcon("languages", [
	["path", {
		d: "m5 8 6 6",
		key: "1wu5hv"
	}],
	["path", {
		d: "m4 14 6-6 2-3",
		key: "1k1g8d"
	}],
	["path", {
		d: "M2 5h12",
		key: "or177f"
	}],
	["path", {
		d: "M7 2h1",
		key: "1t2jsx"
	}],
	["path", {
		d: "m22 22-5-10-5 10",
		key: "don7ne"
	}],
	["path", {
		d: "M14 18h6",
		key: "1m8k6r"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Layers = createLucideIcon("layers", [
	["path", {
		d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
		key: "zw3jo"
	}],
	["path", {
		d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
		key: "1wduqc"
	}],
	["path", {
		d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
		key: "kqbvx6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Link2 = createLucideIcon("link-2", [
	["path", {
		d: "M9 17H7A5 5 0 0 1 7 7h2",
		key: "8i5ue5"
	}],
	["path", {
		d: "M15 7h2a5 5 0 1 1 0 10h-2",
		key: "1b9ql8"
	}],
	["line", {
		x1: "8",
		x2: "16",
		y1: "12",
		y2: "12",
		key: "1jonct"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ListPlus = createLucideIcon("list-plus", [
	["path", {
		d: "M16 5H3",
		key: "m91uny"
	}],
	["path", {
		d: "M11 12H3",
		key: "51ecnj"
	}],
	["path", {
		d: "M16 19H3",
		key: "zzsher"
	}],
	["path", {
		d: "M18 9v6",
		key: "1twb98"
	}],
	["path", {
		d: "M21 12h-6",
		key: "bt1uis"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LoaderCircle = createLucideIcon("loader-circle", [["path", {
	d: "M21 12a9 9 0 1 1-6.219-8.56",
	key: "13zald"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lock = createLucideIcon("lock", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 10 0v4",
	key: "fwvmzm"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Magnet = createLucideIcon("magnet", [
	["path", {
		d: "m12 15 4 4",
		key: "lnac28"
	}],
	["path", {
		d: "M2.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.029-6.029a1 1 0 1 1 3 3l-6.029 6.029a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.365-6.367A1 1 0 0 0 8.716 4.282z",
		key: "nlhkjb"
	}],
	["path", {
		d: "m5 8 4 4",
		key: "j6kj7e"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Menu = createLucideIcon("menu", [
	["path", {
		d: "M4 5h16",
		key: "1tepv9"
	}],
	["path", {
		d: "M4 12h16",
		key: "1lakjw"
	}],
	["path", {
		d: "M4 19h16",
		key: "1djgab"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Moon = createLucideIcon("moon", [["path", {
	d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",
	key: "kfwtm"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pause = createLucideIcon("pause", [["rect", {
	x: "14",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "kaeet6"
}], ["rect", {
	x: "5",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "1wsw3u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Play = createLucideIcon("play", [["path", {
	d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
	key: "10ikf1"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Plus = createLucideIcon("plus", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "M12 5v14",
	key: "s699le"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCcw = createLucideIcon("rotate-ccw", [["path", {
	d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
	key: "1357e3"
}], ["path", {
	d: "M3 3v5h5",
	key: "1xhq8a"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCw = createLucideIcon("rotate-cw", [["path", {
	d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",
	key: "1p45f6"
}], ["path", {
	d: "M21 3v5h-5",
	key: "1q7to0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SearchCheck = createLucideIcon("search-check", [
	["path", {
		d: "m8 11 2 2 4-4",
		key: "1sed1v"
	}],
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["path", {
		d: "m21 21-4.3-4.3",
		key: "1qie3q"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Settings = createLucideIcon("settings", [["path", {
	d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
	key: "1i5ecw"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "3",
	key: "1v7zrd"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldAlert = createLucideIcon("shield-alert", [
	["path", {
		d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
		key: "oel41y"
	}],
	["path", {
		d: "M12 8v4",
		key: "1got3b"
	}],
	["path", {
		d: "M12 16h.01",
		key: "1drbdi"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldCheck = createLucideIcon("shield-check", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Sparkles = createLucideIcon("sparkles", [
	["path", {
		d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
		key: "1s2grr"
	}],
	["path", {
		d: "M20 2v4",
		key: "1rf3ol"
	}],
	["path", {
		d: "M22 4h-4",
		key: "gwowj6"
	}],
	["circle", {
		cx: "4",
		cy: "20",
		r: "2",
		key: "6kqj1y"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SquarePlay = createLucideIcon("square-play", [["rect", {
	x: "3",
	y: "3",
	width: "18",
	height: "18",
	rx: "2",
	key: "h1oib"
}], ["path", {
	d: "M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z",
	key: "kmsa83"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Star = createLucideIcon("star", [["path", {
	d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
	key: "r04s7s"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Sun = createLucideIcon("sun", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "4",
		key: "4exip2"
	}],
	["path", {
		d: "M12 2v2",
		key: "tus03m"
	}],
	["path", {
		d: "M12 20v2",
		key: "1lh1kg"
	}],
	["path", {
		d: "m4.93 4.93 1.41 1.41",
		key: "149t6j"
	}],
	["path", {
		d: "m17.66 17.66 1.41 1.41",
		key: "ptbguv"
	}],
	["path", {
		d: "M2 12h2",
		key: "1t8f8n"
	}],
	["path", {
		d: "M20 12h2",
		key: "1q8mjw"
	}],
	["path", {
		d: "m6.34 17.66-1.41 1.41",
		key: "1m8zz5"
	}],
	["path", {
		d: "m19.07 4.93-1.41 1.41",
		key: "1shlcs"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
// src/utils/segmentEngine.ts
var import_client = require_client();
var MIN_SEGMENT_BYTES = 65536;
var DEFAULT_SCHEDULE = {
	enabled: false,
	startTime: "02:00",
	stopEnabled: false,
	stopTime: "07:00",
	days: [
		0,
		1,
		2,
		3,
		4,
		5,
		6
	]
};
/**
* Splits a known byte total into contiguous, non-overlapping HTTP Range segments.
* Caps connection count between 1 and 32 and avoids tiny segments below MIN_SEGMENT_BYTES.
*/
function createSegments(totalBytes, desiredConnections, minSegmentBytes = MIN_SEGMENT_BYTES) {
	if (!Number.isFinite(totalBytes) || totalBytes <= 0) return [];
	const clampedDesired = Math.max(1, Math.min(32, Math.round(desiredConnections) || 1));
	const maxBySize = Math.max(1, Math.floor(totalBytes / Math.max(1, minSegmentBytes)));
	const count = Math.max(1, Math.min(clampedDesired, maxBySize));
	const baseSize = Math.floor(totalBytes / count);
	const remainder = totalBytes % count;
	const segments = [];
	let cursor = 0;
	for (let i = 0; i < count; i += 1) {
		const segLen = baseSize + (i < remainder ? 1 : 0);
		const start = cursor;
		const end = cursor + segLen - 1;
		segments.push({
			index: i,
			start,
			end,
			downloaded: 0,
			status: "pending"
		});
		cursor = end + 1;
	}
	return segments;
}
function getSegmentLength(segment) {
	return Math.max(0, segment.end - segment.start + 1);
}
function getSegmentProgress(segment) {
	const len = getSegmentLength(segment);
	if (len <= 0) return 0;
	return Math.max(0, Math.min(100, segment.downloaded / len * 100));
}
function sumSegmentsDownloaded(segments) {
	let total = 0;
	for (const seg of segments) total += Math.max(0, seg.downloaded);
	return total;
}
function formatTimeHHMM(date) {
	return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
/**
* Checks whether the current local date/time matches the queue scheduler trigger.
*/
function evaluateScheduleTrigger(schedule, now) {
	if (!schedule.enabled) return null;
	if (!schedule.days.includes(now.getDay())) return null;
	const current = formatTimeHHMM(now);
	if (schedule.startTime === current) return "start";
	if (schedule.stopEnabled && schedule.stopTime === current) return "stop";
	return null;
}
function bufferToHex(buffer) {
	const bytes = new Uint8Array(buffer);
	let out = "";
	for (let i = 0; i < bytes.length; i += 1) out += bytes[i].toString(16).padStart(2, "0");
	return out;
}
async function computeSha256Hex(data) {
	const buf = data instanceof Blob ? await data.arrayBuffer() : data;
	return bufferToHex(await globalThis.crypto.subtle.digest("SHA-256", buf));
}
// src/utils/downloadHelpers.ts
var CATEGORY_LABELS = {
	video: "ویدیو",
	audio: "صوتی",
	document: "اسناد",
	archive: "فشرده",
	software: "نرم‌افزار",
	image: "تصاویر",
	other: "سایر"
};
var VIDEO_QUALITY_OPTIONS = [
	{
		id: "2160p",
		label: "4K Ultra HD (2160p)",
		shortLabel: "4K · 2160p",
		resolution: "3840×2160",
		sizeFactor: 2,
		extension: "mp4",
		mimeType: "video/mp4"
	},
	{
		id: "1080p",
		label: "Full HD (1080p)",
		shortLabel: "1080p HD",
		resolution: "1920×1080",
		sizeFactor: 1,
		extension: "mp4",
		mimeType: "video/mp4"
	},
	{
		id: "720p",
		label: "HD (720p)",
		shortLabel: "720p HD",
		resolution: "1280×720",
		sizeFactor: .62,
		extension: "mp4",
		mimeType: "video/mp4"
	},
	{
		id: "480p",
		label: "SD (480p)",
		shortLabel: "480p",
		resolution: "854×480",
		sizeFactor: .36,
		extension: "mp4",
		mimeType: "video/mp4"
	},
	{
		id: "360p",
		label: "کیفیت کم (360p)",
		shortLabel: "360p",
		resolution: "640×360",
		sizeFactor: .22,
		extension: "mp4",
		mimeType: "video/mp4"
	},
	{
		id: "audio",
		label: "فقط صوت (WAV/MP3)",
		shortLabel: "فقط صوت",
		resolution: "192 kbps",
		sizeFactor: .14,
		extension: "mp3",
		mimeType: "audio/mpeg"
	}
];
function getVideoQualityMeta(quality) {
	return VIDEO_QUALITY_OPTIONS.find((q) => q.id === quality) ?? VIDEO_QUALITY_OPTIONS[1];
}
function estimateVideoSizeForQuality(base1080Bytes, quality) {
	if (!base1080Bytes || !Number.isFinite(base1080Bytes) || base1080Bytes <= 0) return null;
	const meta = getVideoQualityMeta(quality);
	return Math.max(65536, Math.round(base1080Bytes * meta.sizeFactor));
}
function applyQualityToFilename(filename, quality) {
	const safe = sanitizeFilename(filename);
	const dotIdx = safe.lastIndexOf(".");
	return `${(dotIdx > 0 ? safe.slice(0, dotIdx) : safe).replace(/-(?:2160p|1080p|720p|480p|360p|audio)$/i, "")}-${quality}.${getVideoQualityMeta(quality).extension}`;
}
function updateUrlQuality(urlStr, quality) {
	if (!urlStr.startsWith("/api/sample/")) return urlStr;
	const [basePath, existingQuery = ""] = urlStr.split("?");
	const params = new URLSearchParams(existingQuery);
	params.set("quality", quality);
	return `${basePath}?${params.toString()}`;
}
var DEFAULT_SETTINGS = {
	maxConcurrent: 3,
	connectionsPerDownload: 8,
	speedLimitKBps: 0,
	autoStartQueue: true,
	defaultVideoQuality: "1080p",
	language: "en",
	theme: "dark",
	schedule: DEFAULT_SCHEDULE
};
var EXTENSION_CATEGORY_MAP = {
	mp4: "video",
	mkv: "video",
	webm: "video",
	mov: "video",
	avi: "video",
	flv: "video",
	wmv: "video",
	m4v: "video",
	mp3: "audio",
	wav: "audio",
	flac: "audio",
	ogg: "audio",
	m4a: "audio",
	aac: "audio",
	opus: "audio",
	pdf: "document",
	doc: "document",
	docx: "document",
	xls: "document",
	xlsx: "document",
	ppt: "document",
	pptx: "document",
	txt: "document",
	md: "document",
	csv: "document",
	epub: "document",
	json: "document",
	srt: "document",
	vtt: "document",
	ass: "document",
	ssa: "document",
	sub: "document",
	zip: "archive",
	rar: "archive",
	"7z": "archive",
	tar: "archive",
	gz: "archive",
	bz2: "archive",
	xz: "archive",
	exe: "software",
	msi: "software",
	dmg: "software",
	pkg: "software",
	deb: "software",
	rpm: "software",
	apk: "software",
	appimage: "software",
	iso: "software",
	png: "image",
	jpg: "image",
	jpeg: "image",
	webp: "image",
	gif: "image",
	svg: "image",
	avif: "image",
	bmp: "image",
	ico: "image"
};
function inferCategory(filename, mimeType = "") {
	const cleanName = filename.split("?")[0].split("#")[0].toLowerCase();
	const dotIdx = cleanName.lastIndexOf(".");
	if (dotIdx > -1 && dotIdx < cleanName.length - 1) {
		const ext = cleanName.slice(dotIdx + 1);
		if (ext in EXTENSION_CATEGORY_MAP) return EXTENSION_CATEGORY_MAP[ext];
	}
	const mime = mimeType.toLowerCase();
	if (mime.startsWith("video/")) return "video";
	if (mime.startsWith("audio/")) return "audio";
	if (mime.startsWith("image/")) return "image";
	if (mime.includes("pdf") || mime.includes("word") || mime.includes("excel") || mime.includes("spreadsheet") || mime.includes("presentation") || mime.startsWith("text/") || mime.includes("json")) return "document";
	if (mime.includes("zip") || mime.includes("compressed") || mime.includes("tar") || mime.includes("gzip") || mime.includes("7z") || mime.includes("rar")) return "archive";
	if (mime.includes("octet-stream") || mime.includes("msdownload") || mime.includes("android.package") || mime.includes("debian")) return "software";
	return "other";
}
function sanitizeFilename(raw) {
	const cleaned = (raw.replace(/\\/g, "/").split("/").pop() || "").replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_").replace(/^\.+/, "").trim();
	if (!cleaned) return "downloaded-file";
	return cleaned.length > 140 ? cleaned.slice(0, 140) : cleaned;
}
function extractFilenameFromUrl(urlStr) {
	try {
		const parsed = new URL(urlStr, "http://localhost");
		const last = parsed.pathname.split("/").filter(Boolean).pop();
		if (last) return sanitizeFilename(decodeURIComponent(last));
		return sanitizeFilename(parsed.hostname || "downloaded-file");
	} catch {
		return "downloaded-file";
	}
}
function getDisplayHost(urlStr, isSample, lang = "en") {
	if (isSample || urlStr.startsWith("/api/sample/") || urlStr.startsWith("/api/subtitle/")) return lang === "fa" ? "منبع داخلی" : "Built-in sample";
	try {
		return new URL(urlStr).hostname.replace(/^www\./, "");
	} catch {
		return lang === "fa" ? "لینک نامشخص" : "Unknown source";
	}
}
function isValidDownloadUrl(input, lang = "en") {
	const isFa = lang === "fa";
	const trimmed = input.trim();
	if (!trimmed) return {
		ok: false,
		error: isFa ? "لطفاً آدرس فایل را وارد کنید." : "Please enter a file URL."
	};
	if (/^\/api\/sample\/[a-z0-9-]+(\?quality=(2160p|1080p|720p|480p|360p|audio))?$/i.test(trimmed)) return {
		ok: true,
		normalized: trimmed
	};
	if (/^\/api\/subtitle\/[a-z0-9-]+(\?[a-z0-9=&_-]+)?$/i.test(trimmed)) return {
		ok: true,
		normalized: trimmed
	};
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return {
			ok: false,
			error: isFa ? "ساختار آدرس اینترنتی معتبر نیست." : "The URL format is not valid."
		};
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return {
		ok: false,
		error: isFa ? "فقط لینک‌های http و https پشتیبانی می‌شوند." : "Only http and https links are supported."
	};
	if (parsed.username || parsed.password) return {
		ok: false,
		error: isFa ? "آدرس‌های دارای نام کاربری یا رمز عبور مجاز نیستند." : "URLs containing usernames or passwords are not allowed."
	};
	const host = parsed.hostname.toLowerCase();
	if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return {
		ok: false,
		error: isFa ? "دانلود از آدرس‌های داخلی یا محلی مجاز نیست." : "Downloading from local or internal addresses is not allowed."
	};
	return {
		ok: true,
		normalized: parsed.toString()
	};
}
function parseBatchUrls(rawText) {
	const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
	const seen = /* @__PURE__ */ new Set();
	const valid = [];
	const invalid = [];
	let duplicates = 0;
	for (const line of lines) {
		const check = isValidDownloadUrl(line);
		if (!check.ok || !check.normalized) {
			invalid.push(line);
			continue;
		}
		if (seen.has(check.normalized)) {
			duplicates += 1;
			continue;
		}
		seen.add(check.normalized);
		valid.push(check.normalized);
	}
	return {
		valid,
		invalid,
		duplicates
	};
}
function formatBytes(bytes, decimals = 1, lang = "fa") {
	if (bytes === null || bytes === void 0 || !Number.isFinite(bytes) || bytes < 0) return lang === "fa" ? "نامشخص" : "Unknown";
	if (bytes === 0) return "0 B";
	const k = 1024;
	const units = [
		"B",
		"KB",
		"MB",
		"GB",
		"TB"
	];
	const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
	const value = bytes / Math.pow(k, i);
	const precision = i === 0 ? 0 : value >= 100 ? 0 : decimals;
	return `${value.toFixed(precision)} ${units[i]}`;
}
function formatSpeed(bytesPerSecond) {
	if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return "0 B/s";
	return `${formatBytes(bytesPerSecond, bytesPerSecond >= 1048576 ? 2 : 1)}/s`;
}
function formatEta(seconds, lang = "fa") {
	if (seconds === null || seconds === void 0 || !Number.isFinite(seconds) || seconds < 0) return "—";
	const rounded = Math.ceil(seconds);
	if (rounded < 60) return lang === "fa" ? `${rounded} ثانیه` : `${rounded}s`;
	const hrs = Math.floor(rounded / 3600);
	const mins = Math.floor(rounded % 3600 / 60);
	const secs = rounded % 60;
	const pad = (n) => String(n).padStart(2, "0");
	if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
	return `${pad(mins)}:${pad(secs)}`;
}
function formatDateLocale(timestamp, lang = "en") {
	if (!timestamp) return "—";
	try {
		return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", {
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit"
		}).format(new Date(timestamp));
	} catch {
		return new Date(timestamp).toLocaleString();
	}
}
function calculateProgress(downloadedBytes, totalBytes) {
	if (!totalBytes || totalBytes <= 0) return 0;
	const pct = downloadedBytes / totalBytes * 100;
	return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}
function smoothSpeed(previousBps, sampleBps, alpha = .35) {
	if (!Number.isFinite(sampleBps) || sampleBps < 0) return previousBps;
	if (previousBps <= 0) return sampleBps;
	return previousBps * (1 - alpha) + sampleBps * alpha;
}
function calculateEtaSeconds(downloadedBytes, totalBytes, speedBps) {
	if (!totalBytes || totalBytes <= downloadedBytes || speedBps <= 0) return null;
	return (totalBytes - downloadedBytes) / speedBps;
}
function calculateThrottleDelayMs(chunkBytes, limitKBps, activeCount) {
	if (limitKBps <= 0 || chunkBytes <= 0) return 0;
	const perDownloadBps = limitKBps * 1024 / Math.max(1, activeCount);
	if (perDownloadBps <= 0) return 0;
	const delay = chunkBytes / perDownloadBps * 1e3;
	return Math.min(1500, Math.max(0, Math.round(delay)));
}
function filterDownloads(items, options) {
	const query = options.searchQuery.trim().toLowerCase();
	const filtered = items.filter((item) => {
		if (options.statusFilter !== "all" && item.status !== options.statusFilter) return false;
		if (options.categoryFilter !== "all" && item.category !== options.categoryFilter) return false;
		if (query) {
			if (!`${item.filename} ${item.url} ${CATEGORY_LABELS[item.category]} ${item.note ?? ""}`.toLowerCase().includes(query)) return false;
		}
		return true;
	});
	const dir = options.sortDirection === "asc" ? 1 : -1;
	const statusOrder = {
		downloading: 0,
		queued: 1,
		paused: 2,
		failed: 3,
		completed: 4
	};
	return [...filtered].sort((a, b) => {
		switch (options.sortField) {
			case "filename": return a.filename.localeCompare(b.filename, "fa") * dir;
			case "totalBytes": return ((a.totalBytes ?? 0) - (b.totalBytes ?? 0)) * dir;
			case "progress": return (calculateProgress(a.downloadedBytes, a.totalBytes) - calculateProgress(b.downloadedBytes, b.totalBytes)) * dir;
			case "status": return (statusOrder[a.status] - statusOrder[b.status]) * dir;
			default: return (a.createdAt - b.createdAt) * dir;
		}
	});
}
function computeDownloadStats(items) {
	const byCategory = {
		video: 0,
		audio: 0,
		document: 0,
		archive: 0,
		software: 0,
		image: 0,
		other: 0
	};
	let active = 0;
	let paused = 0;
	let queued = 0;
	let completed = 0;
	let failed = 0;
	let totalSpeedBps = 0;
	let totalDownloadedBytes = 0;
	for (const item of items) {
		byCategory[item.category] += 1;
		totalDownloadedBytes += Math.max(0, item.downloadedBytes || 0);
		if (item.status === "downloading") {
			active += 1;
			totalSpeedBps += Math.max(0, item.speedBps || 0);
		} else if (item.status === "paused") paused += 1;
		else if (item.status === "queued") queued += 1;
		else if (item.status === "completed") completed += 1;
		else if (item.status === "failed") failed += 1;
	}
	return {
		total: items.length,
		active,
		paused,
		queued,
		completed,
		failed,
		totalSpeedBps,
		totalDownloadedBytes,
		byCategory
	};
}
function createSeedDownloads(now = Date.now()) {
	const mountainBase = 5242880;
	const archBase = 3355443.2;
	return [
		{
			id: "seed-video-mountain",
			url: "/api/sample/mountain-video?quality=1080p",
			isSample: true,
			filename: "mountain-timelapse-1080p.mp4",
			category: "video",
			mimeType: "video/mp4",
			status: "paused",
			totalBytes: mountainBase,
			downloadedBytes: Math.round(mountainBase * .42),
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: now - 36e4,
			startedAt: now - 3e5,
			completedAt: null,
			errorMessage: null,
			videoQuality: "1080p",
			baseSizeBytes: mountainBase,
			note: "ویدیو نمونه تایم‌لپس کوهستان با قابلیت تغییر کیفیت پیش از ادامه دانلود"
		},
		{
			id: "seed-video-architecture",
			url: "/api/sample/architecture-video?quality=720p",
			isSample: true,
			filename: "persian-architecture-720p.mp4",
			category: "video",
			mimeType: "video/mp4",
			status: "paused",
			totalBytes: estimateVideoSizeForQuality(archBase, "720p"),
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: now - 72e4,
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			videoQuality: "720p",
			baseSizeBytes: archBase,
			note: "مستند کوتاه معماری با امکان انتخاب کیفیت از 360p تا 4K یا فقط صوت"
		},
		{
			id: "seed-archive-bundle",
			url: "/api/sample/demo-bundle",
			isSample: true,
			filename: "fluxget-assets-bundle.zip",
			category: "archive",
			mimeType: "application/zip",
			status: "paused",
			totalBytes: 4194304,
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: now - 144e4,
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			note: "بسته نمونه فشرده ۴ مگابایتی برای آزمایش توقف و ادامه"
		},
		{
			id: "seed-guide-pdf",
			url: "/api/sample/guide-pdf",
			isSample: true,
			filename: "fluxget-user-guide.pdf",
			category: "document",
			mimeType: "application/pdf",
			status: "paused",
			totalBytes: 877,
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: now - 27e5,
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			note: "دفترچه راهنمای فشرده برنامه در قالب PDF"
		},
		{
			id: "seed-ambient-audio",
			url: "/api/sample/ambient-wav",
			isSample: true,
			filename: "calm-chord-loop.wav",
			category: "audio",
			mimeType: "audio/wav",
			status: "completed",
			totalBytes: 352844,
			downloadedBytes: 352844,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: now - 57e5,
			startedAt: now - 564e4,
			completedAt: now - 558e4,
			errorMessage: null,
			note: "فایل صوتی نمونه با فرمت استاندارد WAV"
		}
	];
}
// src/utils/torrentParser.ts
var MAX_BENCODE_DEPTH = 16;
var MAX_TORRENT_BYTES = 5242880;
var TEXT_DECODER = new TextDecoder("utf-8", { fatal: false });
var TEXT_ENCODER = new TextEncoder();
function readIntUntil(ctx, terminatorByte) {
	const start = ctx.pos;
	while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== terminatorByte) ctx.pos += 1;
	if (ctx.pos >= ctx.bytes.length) throw new Error("Malformed bencode integer or string length");
	const numStr = TEXT_DECODER.decode(ctx.bytes.subarray(start, ctx.pos));
	if (!/^-?\d+$/.test(numStr)) throw new Error(`Invalid numeric token: ${numStr}`);
	ctx.pos += 1;
	return Number.parseInt(numStr, 10);
}
function decodeValue(ctx, depth) {
	if (depth > MAX_BENCODE_DEPTH) throw new Error("Torrent nesting depth exceeded safety limit");
	if (ctx.pos >= ctx.bytes.length) throw new Error("Unexpected end of bencode data");
	const ch = ctx.bytes[ctx.pos];
	if (ch === 105) {
		ctx.pos += 1;
		return readIntUntil(ctx, 101);
	}
	if (ch === 108) {
		ctx.pos += 1;
		const list = [];
		while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== 101) list.push(decodeValue(ctx, depth + 1));
		if (ctx.pos >= ctx.bytes.length) throw new Error("Unterminated bencode list");
		ctx.pos += 1;
		return list;
	}
	if (ch === 100) {
		ctx.pos += 1;
		const dict = Object.create(null);
		while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== 101) {
			const keyBytes = decodeByteString(ctx);
			const key = TEXT_DECODER.decode(keyBytes);
			const valStart = ctx.pos;
			const val = decodeValue(ctx, depth + 1);
			if (depth === 0 && key === "info") {
				ctx.infoStart = valStart;
				ctx.infoEnd = ctx.pos;
			}
			if (key !== "__proto__" && key !== "constructor" && key !== "prototype") dict[key] = val;
		}
		if (ctx.pos >= ctx.bytes.length) throw new Error("Unterminated bencode dictionary");
		ctx.pos += 1;
		return dict;
	}
	if (ch >= 48 && ch <= 57) return decodeByteString(ctx);
	throw new Error(`Unexpected bencode byte 0x${ch.toString(16)} at offset ${ctx.pos}`);
}
function decodeByteString(ctx) {
	const len = readIntUntil(ctx, 58);
	if (len < 0 || ctx.pos + len > ctx.bytes.length) throw new Error("Invalid bencode byte string length");
	const slice = ctx.bytes.subarray(ctx.pos, ctx.pos + len);
	ctx.pos += len;
	return slice;
}
function isDict(val) {
	return Boolean(val) && typeof val === "object" && !Array.isArray(val) && !(val instanceof Uint8Array);
}
function asString(val) {
	if (val instanceof Uint8Array) return TEXT_DECODER.decode(val);
	return "";
}
function base32ToHex(b32) {
	const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
	const cleaned = b32.toUpperCase().replace(/[^A-Z2-7]/g, "");
	if (cleaned.length !== 32) return null;
	let bits = "";
	for (const ch of cleaned) {
		const idx = alphabet.indexOf(ch);
		if (idx === -1) return null;
		bits += idx.toString(2).padStart(5, "0");
	}
	let hex = "";
	for (let i = 0; i + 4 <= 160; i += 4) hex += Number.parseInt(bits.slice(i, i + 4), 2).toString(16);
	return hex;
}
/**
* Parses a magnet:?xt=urn:btih:... URI into structured metadata.
*/
function parseMagnetUri(rawUri) {
	const trimmed = rawUri.trim();
	if (!/^magnet:\?/i.test(trimmed)) return {
		ok: false,
		error: "Invalid magnet URI prefix."
	};
	let params;
	try {
		params = new URL(trimmed).searchParams;
	} catch {
		return {
			ok: false,
			error: "Malformed magnet URI."
		};
	}
	const xtValues = params.getAll("xt");
	let infoHash = "";
	for (const xt of xtValues) {
		const match = xt.match(/^urn:btih:([a-fA-F0-9]{40}|[A-Za-z2-7]{32})$/i);
		if (match?.[1]) {
			infoHash = match[1].length === 40 ? match[1].toLowerCase() : base32ToHex(match[1]) ?? "";
			if (infoHash) break;
		}
	}
	if (!infoHash) return {
		ok: false,
		error: "Magnet link is missing a valid SHA-1 info hash (btih)."
	};
	const name = params.get("dn")?.trim() || `torrent-${infoHash.slice(0, 8)}`;
	const trackers = Array.from(new Set(params.getAll("tr").map((t) => t.trim()).filter((t) => /^(https?|udp):\/\//i.test(t)))).slice(0, 20);
	const webSeedUrl = [
		...params.getAll("ws"),
		...params.getAll("as"),
		...params.getAll("xs")
	].find((candidate) => /^https?:\/\//i.test(candidate.trim()))?.trim();
	const totalBytes = Number.parseInt(params.get("xl") || "0", 10) || 0;
	return {
		ok: true,
		meta: {
			name,
			infoHash,
			totalBytes,
			pieceLength: 0,
			trackers,
			files: [{
				path: name,
				length: totalBytes,
				selected: true
			}],
			isMagnet: true,
			magnetUri: trimmed,
			webSeedUrl
		}
	};
}
/**
* Parses a real .torrent binary (Bencode format) and computes its genuine SHA-1 info hash.
*/
async function parseTorrentBytes(rawBytes) {
	if (rawBytes.byteLength === 0) return {
		ok: false,
		error: "Torrent file is empty."
	};
	if (rawBytes.byteLength > MAX_TORRENT_BYTES) return {
		ok: false,
		error: "Torrent file exceeds the 5 MB limit."
	};
	try {
		const ctx = {
			bytes: rawBytes,
			pos: 0,
			infoStart: -1,
			infoEnd: -1
		};
		const root = decodeValue(ctx, 0);
		if (!isDict(root)) return {
			ok: false,
			error: "Torrent root must be a bencoded dictionary."
		};
		const info = root.info;
		if (!isDict(info) || ctx.infoStart < 0 || ctx.infoEnd <= ctx.infoStart) return {
			ok: false,
			error: "Torrent is missing its info dictionary."
		};
		const infoSlice = rawBytes.subarray(ctx.infoStart, ctx.infoEnd);
		const infoCopy = new Uint8Array(infoSlice.byteLength);
		infoCopy.set(infoSlice);
		const infoHash = bufferToHex(await globalThis.crypto.subtle.digest("SHA-1", infoCopy.buffer));
		const name = asString(info.name) || `torrent-${infoHash.slice(0, 8)}`;
		const pieceLength = typeof info["piece length"] === "number" ? info["piece length"] : 0;
		const trackerSet = /* @__PURE__ */ new Set();
		const mainAnnounce = asString(root.announce);
		if (mainAnnounce) trackerSet.add(mainAnnounce);
		if (Array.isArray(root["announce-list"])) {
			for (const tier of root["announce-list"]) if (Array.isArray(tier)) for (const t of tier) {
				const url = asString(t);
				if (url) trackerSet.add(url);
			}
		}
		const files = [];
		let totalBytes = 0;
		if (Array.isArray(info.files)) for (const entry of info.files) {
			if (!isDict(entry)) continue;
			const length = typeof entry.length === "number" && entry.length >= 0 ? entry.length : 0;
			const filePath = (Array.isArray(entry.path) ? entry.path.map((p) => asString(p)).filter(Boolean) : []).join("/") || "file";
			files.push({
				path: filePath,
				length,
				selected: true
			});
			totalBytes += length;
		}
		else if (typeof info.length === "number" && info.length >= 0) {
			files.push({
				path: name,
				length: info.length,
				selected: true
			});
			totalBytes = info.length;
		}
		if (files.length === 0) return {
			ok: false,
			error: "Torrent contains no file entries."
		};
		return {
			ok: true,
			meta: {
				name,
				infoHash,
				totalBytes,
				pieceLength,
				trackers: Array.from(trackerSet).slice(0, 20),
				files,
				isMagnet: false
			}
		};
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : "Unable to parse torrent metadata."
		};
	}
}
function encodeBencodeString(str) {
	return `${TEXT_ENCODER.encode(str).byteLength}:${str}`;
}
/**
* Generates a real, valid multi-file Bencoded .torrent binary for interactive testing
* of selective file picking without needing an external .torrent file.
*/
function buildSampleTorrentBytes() {
	const encodedFiles = [
		{
			path: ["docs", "fluxget-manual.pdf"],
			length: 2527232
		},
		{
			path: ["media", "overview-1080p.mp4"],
			length: 0x9400000
		},
		{
			path: ["media", "overview-720p.mp4"],
			length: 85983232
		},
		{
			path: ["assets", "icon-pack.zip"],
			length: 19398656
		},
		{
			path: ["README.txt"],
			length: 14336
		}
	].map((f) => `d6:lengthi${f.length}e4:pathl${f.path.map(encodeBencodeString).join("")}ee`).join("");
	const bencoded = `d8:announce${encodeBencodeString("https://tracker.open-example.org/announce")}13:announce-listll${encodeBencodeString("https://tracker.open-example.org/announce")}el${encodeBencodeString("udp://tracker.example.net:6969/announce")}ee4:infod5:filesl${encodedFiles}e4:name${encodeBencodeString("fluxget-open-starter-pack")}12:piece lengthi262144e6:pieces20:01234567890123456789ee`;
	return TEXT_ENCODER.encode(bencoded);
}
function sumSelectedTorrentBytes(files) {
	return files.reduce((sum, f) => f.selected ? sum + f.length : sum, 0);
}
// src/i18n/translations.ts
var EN_TRANSLATIONS = {
	appName: "FluxGet",
	docTitle: "FluxGet — Multi-Connection Download Manager",
	newDownload: "New Download",
	closeMenu: "Close menu",
	openMenu: "Open menu",
	closeBackdrop: "Close menu backdrop",
	statusesHeading: "Status",
	categoriesHeading: "Categories",
	filtersNavLabel: "Download filters",
	settings: "Settings",
	languageLabel: "Language",
	lightMode: "Light Mode",
	darkMode: "Dark Mode",
	switchToLight: "Switch to light mode",
	switchToDark: "Switch to dark mode",
	itemsCount: (count) => `${count} ${count === 1 ? "item" : "items"}`,
	searchPlaceholder: "Search name or URL...",
	searchPlaceholderMobile: "Search filename or URL...",
	searchAriaLabel: "Search downloads",
	pauseAll: "Pause All",
	startAll: "Start All",
	summaryAria: "Download summary",
	liveSpeed: "Live Speed",
	activeDownloads: "Active",
	totalDownloaded: "Downloaded",
	speedLimit: "Speed Limit",
	unlimited: "Unlimited",
	speedChartLabel: "Live Speed Chart",
	speedChartAria: "Live download speed chart",
	peakLabel: "Peak: ",
	readyToReceive: "Ready",
	quickAddAria: "Quick add URL",
	quickUrlPlaceholder: "Paste a direct file URL here (https://example.com/file.zip)",
	quickUrlAria: "Direct file URL for quick add",
	addLink: "Add Link",
	batch: "Batch",
	quickTest: "Quick Test",
	downloadListAria: "Download list",
	selectedCount: (count) => `${count} selected`,
	resumeSelected: "Resume Selected",
	pause: "Pause",
	delete: "Delete",
	selectAllVisible: "Select all visible items",
	colFilename: "File Name",
	colSize: "Size",
	colProgress: "Progress & Status",
	colSpeedEta: "Speed / ETA",
	colActions: "Actions",
	sizeMobileLabel: "Size",
	speedMobileLabel: "Speed",
	unknownSize: "Unknown",
	calculatingEta: "Calculating...",
	etaPrefix: "ETA: ",
	internalSource: "Built-in sample",
	unknownLink: "Unknown source",
	selectItemAria: (name) => `Select ${name}`,
	viewDetailsAria: (name) => `View details for ${name}`,
	progressAria: (name) => `Download progress for ${name}`,
	selectQualityAria: (name) => `Select quality for ${name}`,
	pauseAria: (name) => `Pause download ${name}`,
	resumeAction: "Resume",
	startAction: "Start",
	resumeAria: (name, hasProgress) => `${hasProgress ? "Resume" : "Start"} download ${name}`,
	retryTitle: "Retry",
	retryAria: (name) => `Retry ${name}`,
	saveTitle: "Save file to device",
	saveAria: (name) => `Save file ${name}`,
	detailsTitle: "File details",
	detailsAria: (name) => `Details for ${name}`,
	deleteTitle: "Remove from list",
	deleteAria: (name) => `Remove ${name}`,
	emptyFilteredTitle: "No matching files found",
	emptyDefaultTitle: "Your download list is empty",
	emptyFilteredDesc: "Try adjusting your search query or selected category to see more downloads.",
	emptyDefaultDesc: "Add a direct http or https link to get started, or try downloading a built-in sample file.",
	clearFilters: "Clear Filters",
	testWithSample: "Try Sample File",
	scopeNote: "FluxGet supports direct, public, and authorized HTTP/HTTPS links only.",
	addModalTitle: "Add New Download",
	closeModal: "Close dialog",
	closeAddModalAria: "Close add download dialog",
	tabSingle: "Single Direct Link",
	tabBatch: "Batch Import",
	singleUrlLabel: "Direct File URL (HTTP / HTTPS)",
	checkLink: "Inspect Link",
	singleUrlHint: "Only public and authorized direct file links are supported.",
	probeSuccess: "File metadata retrieved successfully",
	probeFailed: "Unable to retrieve file info from this URL.",
	probeNetworkError: "Failed to contact the server while inspecting the URL.",
	resumableShort: "Resumable",
	nonResumableShort: "Single stream",
	saveFilenameLabel: "Save As Filename",
	categoryLabel: "Category",
	videoQualityHeading: "Select Video Quality",
	videoQualityAria: "Select video quality",
	samplesHint: "Or pick a built-in sample file to test:",
	startImmediatelyLabel: "Start downloading immediately after adding",
	cancel: "Cancel",
	addToDownloads: "Add to Downloads",
	batchLabel: "Enter one direct file URL per line",
	batchValid: (n) => `${n} valid`,
	batchDuplicate: (n) => `${n} duplicate`,
	batchInvalid: (n) => `${n} invalid`,
	batchErrorEmpty: "Enter at least one valid http or https URL.",
	autoStartBatchLabel: "Auto-start queue up to max concurrency",
	addBatchCount: (n) => `Add (${n} links)`,
	addLinks: "Add Links",
	detailsDrawerAria: "Download details",
	closeDetailsBackdrop: "Close details panel",
	closeDetails: "Close details",
	fileDetailsTitle: "File Details",
	downloadProgress: "Download Progress",
	sourceUrl: "Source URL",
	copyLink: "Copy link",
	copied: "Copied",
	errorCause: "Error reason:",
	changeVideoQualityAria: "Change video quality",
	mimeType: "Content Type (MIME)",
	resumeSupport: "Pause & Resume",
	supported: "Supported",
	notSupported: "Not supported",
	etaLabel: "Time Remaining",
	addedAt: "Added",
	completedAt: "Completed",
	pauseDownload: "Pause Download",
	resumeDownload: "Resume Download",
	startDownload: "Start Download",
	retryDownload: "Retry Download",
	saveFile: "Save File",
	settingsTitle: "Download Settings",
	closeSettingsBackdrop: "Close settings dialog",
	close: "Close",
	maxConcurrentLabel: "Max Concurrent Downloads",
	filesUnit: (n) => `${n} ${n === 1 ? "file" : "files"}`,
	speedLimitInputLabel: "Global Speed Limit (KB/s)",
	speedLimitHintBefore: "Set to ",
	speedLimitHintAfter: " for unlimited speed.",
	defaultQualityLabel: "Default Video Quality",
	appLanguageLabel: "Interface Language",
	autoStartQueueLabel: "Automatically start the next queued item",
	clearCompletedBtn: (n) => `Clear completed downloads (${n})`,
	areYouSure: "Are you sure?",
	confirmClear: "Confirm Clear",
	saveSettings: "Save Settings",
	toastCompleted: (name) => `Completed "${name}".`,
	toastFailed: (name) => `Failed to download "${name}".`,
	toastAllPaused: "All active downloads paused.",
	toastSaved: (name) => `Saved "${name}".`,
	toastPreparingSave: (name) => `Preparing "${name}" to save...`,
	toastSaveFailed: (name) => `Could not re-save "${name}".`,
	toastQualityChanged: (label) => `Video quality set to ${label}.`,
	toastAdded: (name) => `Added "${name}" to downloads.`,
	toastBatchAdded: (n) => `Added ${n} new links to the list.`,
	toastSelectedDeleted: "Selected items removed.",
	toastCompletedCleared: "Completed downloads cleared.",
	toastSettingsSaved: "Settings saved.",
	errEmptyUrl: "Please enter a file URL.",
	errInvalidUrl: "The URL format is not valid.",
	errSchemeOnly: "Only http and https links are supported.",
	errNoCredentials: "URLs containing usernames or passwords are not allowed.",
	errNoLocalhost: "Downloading from local or internal addresses is not allowed.",
	errInvalidLink: "Invalid download link.",
	errServerCode: (code) => `Server error (HTTP ${code})`,
	errNoStreamBody: "Response did not contain a readable stream.",
	errUnknownDownload: "An unexpected error occurred while downloading.",
	sampleNotes: {
		"seed-video-mountain": "Sample mountain timelapse video with selectable quality before resuming",
		"seed-video-architecture": "Short architecture documentary with 360p to 4K or audio-only options",
		"seed-archive-bundle": "4 MB sample ZIP archive for testing pause, resume, and live speed",
		"seed-guide-pdf": "Compact sample PDF user guide",
		"seed-ambient-audio": "Standard WAV audio loop sample"
	},
	sampleTitles: {
		"mountain-video": "Mountain Timelapse Video",
		"architecture-video": "Architecture Documentary Video",
		"demo-bundle": "Sample ZIP Archive (4 MB)",
		"guide-pdf": "User Guide PDF",
		"ambient-wav": "Ambient Audio WAV",
		"diagram-svg": "Flow Diagram SVG"
	},
	statusLabels: {
		downloading: "Downloading",
		paused: "Paused",
		queued: "Queued",
		completed: "Completed",
		failed: "Failed"
	},
	allDownloadsLabel: "All Downloads",
	categoryLabels: {
		video: "Video",
		audio: "Audio",
		document: "Documents",
		archive: "Archives",
		software: "Software",
		image: "Images",
		other: "Other"
	},
	qualityLabels: {
		"2160p": {
			label: "4K Ultra HD (2160p)",
			shortLabel: "4K · 2160p",
			selectLabel: "4K · 2160p"
		},
		"1080p": {
			label: "Full HD (1080p)",
			shortLabel: "1080p HD",
			selectLabel: "1080p HD"
		},
		"720p": {
			label: "HD (720p)",
			shortLabel: "720p HD",
			selectLabel: "720p HD"
		},
		"480p": {
			label: "SD (480p)",
			shortLabel: "480p",
			selectLabel: "480p"
		},
		"360p": {
			label: "Low (360p)",
			shortLabel: "360p",
			selectLabel: "360p"
		},
		audio: {
			label: "Audio Only (MP3)",
			shortLabel: "Audio Only",
			selectLabel: "Audio (MP3)"
		}
	},
	tabDownloads: "Downloads",
	tabBrowser: "Browser",
	browserTitle: "Built-in Browser",
	browserBack: "Back",
	browserForward: "Forward",
	browserReload: "Reload",
	browserHome: "Home",
	browserBookmarkAdd: "Bookmark this page",
	browserBookmarkRemove: "Remove bookmark",
	browserAddressPlaceholder: "Enter a public website URL (https://example.com) or pick a demo site...",
	browserAddressAria: "Browser address bar",
	browserGo: "Go",
	browserScanLinks: "Scan Links",
	browserScanning: "Scanning...",
	browserOpenExternal: "Open in new tab",
	browserGrabberBtn: (count) => `Links (${count})`,
	browserGrabberTitle: "Detected Downloadable Links",
	browserGrabberEmpty: "No direct downloadable files detected on this page yet. Open a demo portal or click Scan Links on any public page.",
	browserDownloadBtn: "Download",
	browserDownloadAll: (count) => `Download All (${count})`,
	browserStartHeading: "Built-in Browser & Link Grabber",
	browserStartSub: "Browse public websites or built-in sample portals, then capture direct video, audio, and file links right into your download queue.",
	browserDemoSites: "Built-in Demo Portals",
	browserBookmarksHeading: "Saved Bookmarks",
	browserMediaHubTitle: "Open Media Hub",
	browserMediaHubDesc: "Preview sample videos with selectable quality (360p to 4K or MP3) and test one-click link grabbing.",
	browserLibraryTitle: "Resource Library",
	browserLibraryDesc: "Browse sample ZIP archives, PDF guides, and vector diagrams ready for pause/resume downloads.",
	browserOpenSite: "Open Site",
	browserExternalNotice: "Direct public preview — some sites restrict embedded viewing via security headers. Use Scan Links to grab direct files or open in a new tab. No VPN or filter-bypass proxy is included.",
	browserInvalidAddress: "Please enter a valid http:// or https:// website URL.",
	browserScopeNote: "FluxGet opens direct, public, and authorized sites only (no VPN, filter bypass, or open proxy).",
	browserScanResult: (count) => count > 0 ? `Detected ${count} downloadable link${count === 1 ? "" : "s"}.` : "No direct file links found on that page.",
	browserScanFailed: "Could not scan this page for direct links.",
	browserQueuedToast: (name) => `Sent "${name}" to download queue.`,
	browserQueuedAllToast: (count) => `Sent ${count} files to download queue.`,
	browserAddedBookmark: "Bookmark saved.",
	browserRemovedBookmark: "Bookmark removed.",
	browserBookmarkHome: "Start",
	browserBookmarkMedia: "Media Hub",
	browserBookmarkLibrary: "Resource Library",
	connectionsLabel: "Connections per Download",
	connectionsUnit: (n) => `${n} ${n === 1 ? "conn" : "conns"}`,
	segmentsHeading: "Parallel Segment Map",
	segmentLabel: (n) => `Part ${n}`,
	connectionsShort: (n) => `${n} conn`,
	tabTorrent: "Torrent / Magnet",
	magnetLabel: "Magnet URI or .torrent File",
	magnetPlaceholder: "magnet:?xt=urn:btih:...",
	parseMagnetBtn: "Inspect Magnet",
	uploadTorrentBtn: "Upload .torrent",
	trySampleTorrentBtn: "Try Sample Torrent",
	torrentInfoHash: "Info Hash (SHA-1)",
	torrentTrackersCount: (n) => `${n} tracker${n === 1 ? "" : "s"}`,
	torrentSelectFiles: "Select Files to Download",
	torrentSelectAll: "Select All",
	torrentClearAll: "Clear",
	torrentSelectedSummary: (selected, total) => `${selected} of ${total} selected`,
	torrentWebNotice: "Full .torrent metadata, SHA-1 info hash, and selective file picking run locally. Direct P2P BitTorrent swarm transfers require a desktop app with raw UDP/TCP sockets (HTTP web seeds download directly).",
	torrentAddBtn: "Add Torrent Entry",
	torrentFilesShort: (selected, total) => `${selected}/${total} files`,
	torrentErrorEmpty: "Inspect a magnet link or upload a .torrent file first.",
	torrentQueuedToast: (name) => `Added torrent metadata "${name}" to list.`,
	schedulerTitle: "Queue Scheduler",
	schedulerBtn: "Scheduler",
	schedulerActiveBadge: "ON",
	schedulerEnable: "Enable automatic queue schedule",
	schedulerEnableHint: "Automatically start queued downloads and pause at the stop time.",
	schedulerStartTime: "Start Queue At",
	schedulerStopEnable: "Stop active downloads at a specific time",
	schedulerStopTime: "Stop Time",
	schedulerDaysLabel: "Active Days",
	saveSchedule: "Save Schedule",
	schedulerSavedToast: "Queue schedule saved.",
	schedulerStartedToast: "Scheduled queue started automatically.",
	schedulerStoppedToast: "Scheduled stop time reached — active downloads paused.",
	weekdayShort: [
		"Sun",
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat"
	],
	sha256Heading: "Integrity Check (SHA-256)",
	sha256ComputeBtn: "Calculate SHA-256",
	sha256Computing: "Computing...",
	sha256ExpectedPlaceholder: "Optional: paste expected SHA-256 hash to verify",
	sha256Verified: "Checksum matched — file verified!",
	sha256Mismatch: "Checksum mismatch — file differs from expected hash.",
	sha256Unavailable: "Re-download or keep this tab open to calculate SHA-256 from local bytes.",
	includePersianSubLabel: "Download with Persian subtitles",
	subtitleBadgeFa: "FA Sub",
	subtitleFormatLabel: "Subtitle format",
	subtitleDownloadOnly: "Subtitle only",
	subtitleCustomUrlLabel: "Optional Persian subtitle URL (.srt / .vtt)",
	subtitleCustomUrlPlaceholder: "https://example.com/movie.fa.srt",
	subtitleQueuedToast: (name) => `Subtitle "${name}" added to queue.`,
	videoAndSubQueuedToast: (videoName, format) => `Queued "${videoName}" + Persian subtitle (.${format}).`,
	watchVideoBtn: "Play",
	playerTitle: "Built-in Video Player",
	playerPlay: "Play",
	playerPause: "Pause",
	playerCcOn: "Persian Subtitles ON",
	playerCcOff: "Persian Subtitles OFF",
	playerDemoBadge: "Sample Preview with Live FA Subtitles",
	playerNoExternalSub: "No Persian subtitle track detected on this external video yet.",
	playerDownloadBtn: "Download Video",
	subtitleTrackLabel: "Subtitle",
	translatorSidebarBtn: "Translate to Persian",
	translatorBtnShort: "Translate FA",
	translatorTitle: "Translate Any Video or Subtitle to Persian",
	translatorSubtitle: "Auto-detects any spoken language and produces faithful, natural Persian subtitles (.srt / .vtt).",
	translatorTabMedia: "Video / Audio",
	translatorTabSubtitles: "SRT / VTT File",
	translatorUploadMediaLabel: "Choose video or audio file",
	translatorUploadMediaHint: "MP4, MKV, WebM, MOV, AVI, MP3, WAV, M4A (up to 4 GB — full-movie auto-chunking)",
	translatorOrUrlLabel: "Or paste a direct public URL",
	translatorMediaUrlPlaceholder: "https://example.com/clip.mp4",
	translatorUploadSubLabel: "Upload .srt / .vtt file",
	translatorSubTextLabel: "Paste SRT or WebVTT subtitle content",
	translatorSubTextPlaceholder: "1\n00:00:01,000 --> 00:00:04,000\nHello, welcome back to the show.",
	translatorSubUrlPlaceholder: "https://example.com/movie.en.srt",
	translatorStyleLabel: "Translation tone",
	translatorStyleFaithful: "Faithful & Unedited",
	translatorStyleFaithfulDesc: "Direct, realistic meaning without omitting or softening slang or dialogue.",
	translatorStyleColloquial: "Colloquial / Cinema",
	translatorStyleColloquialDesc: "Natural spoken Persian tailored for films, series, and podcasts.",
	translatorStyleFormal: "Formal / Documentary",
	translatorStyleFormalDesc: "Standard Persian suited for lectures, news, and documentaries.",
	translatorRunBtn: "Translate to Persian",
	translatorRunningBtn: "Transcribing & translating...",
	translatorDetectedLabel: "Detected",
	translatorCuesCount: (count) => `${count} cues`,
	translatorColOriginal: "Original",
	translatorColPersian: "Persian (editable)",
	translatorEmptyCues: "No spoken dialogue was detected in this media.",
	translatorDownloadFileBtn: "Download",
	translatorSendToQueueBtn: "Send to Downloads",
	translatorApplyPlayerBtn: "Apply to Player",
	translatorCopyBtn: "Copy",
	translatorCopiedToast: "Translated subtitles copied.",
	translatorQueuedToast: (name) => `Added "${name}" to Downloads.`,
	translatorResetBtn: "New translation",
	translatorFileTooLarge: "Selected file exceeds the 4 GB maximum limit.",
	autoTranslatingToast: (name) => `Auto-translating Persian subtitles for "${name}"...`,
	autoTranslatedToast: (name, lang) => `Persian subtitles (${lang} → FA) added for "${name}".`,
	autoTranslateFailedToast: (reason) => `Auto-translation unavailable: ${reason}`,
	autoTranslatingPlayerBadge: "Auto-translating to Persian...",
	autoTranslateReadyBadge: (lang) => `Live FA Subtitles (${lang} → FA)`,
	autoTranslateHint: "If no Persian subtitle is attached, it will automatically translate to Persian (up to 4 GB).",
	jobPhaseUploading: "Uploading video stream...",
	jobPhaseDownloading: "Downloading video stream...",
	jobPhaseProbing: "Inspecting audio & embedded subtitle tracks...",
	jobPhaseExtractingSubtitles: "Extracting embedded subtitle track...",
	jobPhaseExtractingAudio: "Extracting compressed audio chunks...",
	jobPhaseTranslating: (done, total) => total > 0 ? `Translating part ${done} of ${total} into Persian...` : "Translating into Persian...",
	jobEmbeddedSubNote: "Extracted directly from embedded subtitle track",
	jobCancelBtn: "Cancel job"
};
var FA_TRANSLATIONS = {
	appName: "فلاکس‌گت",
	docTitle: "فلاکس‌گت — دانلود منیجر چنداتصاله",
	newDownload: "دانلود جدید",
	closeMenu: "بستن منو",
	openMenu: "باز کردن منو",
	closeBackdrop: "بستن پس‌زمینه منو",
	statusesHeading: "وضعیت‌ها",
	categoriesHeading: "دسته‌بندی فایل‌ها",
	filtersNavLabel: "فیلترهای دانلود",
	settings: "تنظیمات",
	languageLabel: "زبان برنامه",
	lightMode: "حالت روز",
	darkMode: "حالت شب",
	switchToLight: "تغییر به حالت روز",
	switchToDark: "تغییر به حالت شب",
	itemsCount: (count) => `${count} مورد`,
	searchPlaceholder: "جستجو در نام یا آدرس...",
	searchPlaceholderMobile: "جستجو در نام فایل یا آدرس...",
	searchAriaLabel: "جستجو در دانلودها",
	pauseAll: "توقف همه",
	startAll: "شروع همه",
	summaryAria: "خلاصه وضعیت دانلودها",
	liveSpeed: "سرعت لحظه‌ای",
	activeDownloads: "دانلود فعال",
	totalDownloaded: "حجم دریافت‌شده",
	speedLimit: "محدودیت سرعت",
	unlimited: "نامحدود",
	speedChartLabel: "نمودار سرعت لحظه‌ای",
	speedChartAria: "نمودار سرعت لحظه‌ای دانلود",
	peakLabel: "اوج: ",
	readyToReceive: "آماده دریافت",
	quickAddAria: "افزودن سریع لینک",
	quickUrlPlaceholder: "آدرس مستقیم فایل را اینجا وارد کنید...",
	quickUrlAria: "آدرس مستقیم فایل برای افزودن سریع",
	addLink: "افزودن لینک",
	batch: "گروهی",
	quickTest: "تست سریع",
	downloadListAria: "لیست دانلودها",
	selectedCount: (count) => `${count} مورد انتخاب شده است`,
	resumeSelected: "ادامه انتخاب‌شده‌ها",
	pause: "توقف",
	delete: "حذف",
	selectAllVisible: "انتخاب همه موارد قابل مشاهده",
	colFilename: "نام فایل",
	colSize: "حجم",
	colProgress: "پیشرفت و وضعیت",
	colSpeedEta: "سرعت / زمان",
	colActions: "عملیات",
	sizeMobileLabel: "حجم",
	speedMobileLabel: "سرعت",
	unknownSize: "نامشخص",
	calculatingEta: "در حال محاسبه...",
	etaPrefix: "مانده: ",
	internalSource: "منبع داخلی",
	unknownLink: "لینک نامشخص",
	selectItemAria: (name) => `انتخاب ${name}`,
	viewDetailsAria: (name) => `مشاهده جزئیات ${name}`,
	progressAria: (name) => `پیشرفت دانلود ${name}`,
	selectQualityAria: (name) => `انتخاب کیفیت برای ${name}`,
	pauseAria: (name) => `توقف دانلود ${name}`,
	resumeAction: "ادامه",
	startAction: "شروع",
	resumeAria: (name, hasProgress) => `${hasProgress ? "ادامه" : "شروع"} دانلود ${name}`,
	retryTitle: "تلاش مجدد",
	retryAria: (name) => `تلاش مجدد برای ${name}`,
	saveTitle: "ذخیره فایل روی سیستم",
	saveAria: (name) => `ذخیره فایل ${name}`,
	detailsTitle: "جزئیات فایل",
	detailsAria: (name) => `جزئیات ${name}`,
	deleteTitle: "حذف از لیست",
	deleteAria: (name) => `حذف ${name}`,
	emptyFilteredTitle: "هیچ فایلی با این فیلتر پیدا نشد",
	emptyDefaultTitle: "لیست دانلودهای شما خالی است",
	emptyFilteredDesc: "عبارت جستجو یا دسته‌بندی انتخاب‌شده را تغییر دهید تا موارد دیگر نمایش داده شوند.",
	emptyDefaultDesc: "برای شروع، یک لینک مستقیم http یا https اضافه کنید یا دانلود یک فایل نمونه را آزمایش نمایید.",
	clearFilters: "پاک کردن فیلترها",
	testWithSample: "آزمایش با فایل نمونه",
	scopeNote: "فلاکس‌گت فقط از لینک‌های مستقیم، عمومی و مجاز HTTP/HTTPS پشتیبانی می‌کند.",
	addModalTitle: "افزودن دانلود جدید",
	closeModal: "بستن پنجره",
	closeAddModalAria: "بستن پنجره افزودن دانلود",
	tabSingle: "تک لینک مستقیم",
	tabBatch: "افزودن گروهی",
	singleUrlLabel: "آدرس مستقیم فایل (HTTP / HTTPS)",
	checkLink: "بررسی لینک",
	singleUrlHint: "فقط فایل‌های عمومی و مجاز پشتیبانی می‌شوند.",
	probeSuccess: "اطلاعات فایل با موفقیت دریافت شد",
	probeFailed: "امکان دریافت اطلاعات از این لینک وجود ندارد.",
	probeNetworkError: "خطا در ارتباط با سرور برای بررسی لینک.",
	resumableShort: "قابل ادامه",
	nonResumableShort: "بدون توقف",
	saveFilenameLabel: "نام ذخیره فایل",
	categoryLabel: "دسته‌بندی",
	videoQualityHeading: "انتخاب کیفیت ویدیو",
	videoQualityAria: "انتخاب کیفیت ویدیو",
	samplesHint: "یا یکی از فایل‌های نمونه داخلی را برای آزمایش انتخاب کنید:",
	startImmediatelyLabel: "شروع فوری دانلود پس از افزودن",
	cancel: "انصراف",
	addToDownloads: "افزودن به دانلودها",
	batchLabel: "در هر خط یک آدرس مستقیم فایل وارد کنید",
	batchValid: (n) => `${n} لینک معتبر`,
	batchDuplicate: (n) => `${n} تکراری`,
	batchInvalid: (n) => `${n} نامعتبر`,
	batchErrorEmpty: "حداقل یک لینک معتبر http یا https در هر خط وارد کنید.",
	autoStartBatchLabel: "شروع خودکار صف مطابق سقف هم‌زمانی",
	addBatchCount: (n) => `افزودن (${n} مورد)`,
	addLinks: "افزودن لینک‌ها",
	detailsDrawerAria: "جزئیات دانلود",
	closeDetailsBackdrop: "بستن پنل جزئیات",
	closeDetails: "بستن جزئیات",
	fileDetailsTitle: "جزئیات فایل",
	downloadProgress: "پیشرفت دریافت",
	sourceUrl: "نشانی منبع",
	copyLink: "کپی لینک",
	copied: "کپی شد",
	errorCause: "علت خطا:",
	changeVideoQualityAria: "تغییر کیفیت ویدیو",
	mimeType: "نوع محتوا (MIME)",
	resumeSupport: "قابلیت توقف و ادامه",
	supported: "پشتیبانی می‌شود",
	notSupported: "پشتیبانی نمی‌شود",
	etaLabel: "زمان باقی‌مانده",
	addedAt: "زمان افزودن",
	completedAt: "زمان تکمیل",
	pauseDownload: "توقف دانلود",
	resumeDownload: "ادامه دانلود",
	startDownload: "شروع دانلود",
	retryDownload: "تلاش مجدد",
	saveFile: "ذخیره فایل",
	settingsTitle: "تنظیمات دانلود",
	closeSettingsBackdrop: "بستن پنجره تنظیمات",
	close: "بستن",
	maxConcurrentLabel: "حداکثر دانلود هم‌زمان",
	filesUnit: (n) => `${n} فایل`,
	speedLimitInputLabel: "محدودیت سرعت کل (KB/s)",
	speedLimitHintBefore: "مقدار ",
	speedLimitHintAfter: " به معنی سرعت نامحدود است.",
	defaultQualityLabel: "کیفیت پیش‌فرض ویدیوها",
	appLanguageLabel: "زبان رابط کاربری",
	autoStartQueueLabel: "شروع خودکار فایل بعدی در صف پس از تکمیل دانلود",
	clearCompletedBtn: (n) => `پاک‌سازی دانلودهای تکمیل‌شده (${n})`,
	areYouSure: "مطمئن هستید؟",
	confirmClear: "تأیید پاک‌سازی",
	saveSettings: "ذخیره تنظیمات",
	toastCompleted: (name) => `دانلود «${name}» تکمیل شد.`,
	toastFailed: (name) => `خطا در دانلود «${name}»`,
	toastAllPaused: "همه دانلودهای فعال متوقف شدند.",
	toastSaved: (name) => `فایل «${name}» ذخیره شد.`,
	toastPreparingSave: (name) => `در حال آماده‌سازی «${name}» برای ذخیره...`,
	toastSaveFailed: (name) => `امکان ذخیره مجدد «${name}» وجود نداشت.`,
	toastQualityChanged: (label) => `کیفیت فایل به ${label} تغییر کرد.`,
	toastAdded: (name) => `«${name}» به لیست دانلود افزوده شد.`,
	toastBatchAdded: (n) => `${n} لینک جدید به لیست افزوده شد.`,
	toastSelectedDeleted: "موارد انتخاب‌شده حذف شدند.",
	toastCompletedCleared: "دانلودهای تکمیل‌شده پاک‌سازی شدند.",
	toastSettingsSaved: "تنظیمات با موفقیت ذخیره شد.",
	errEmptyUrl: "لطفاً آدرس فایل را وارد کنید.",
	errInvalidUrl: "ساختار آدرس اینترنتی معتبر نیست.",
	errSchemeOnly: "فقط لینک‌های http و https پشتیبانی می‌شوند.",
	errNoCredentials: "آدرس‌های دارای نام کاربری یا رمز عبور مجاز نیستند.",
	errNoLocalhost: "دانلود از آدرس‌های داخلی یا محلی مجاز نیست.",
	errInvalidLink: "آدرس لینک معتبر نیست.",
	errServerCode: (code) => `خطای سرور (کد ${code})`,
	errNoStreamBody: "پاسخ دریافتی فاقد جریان داده است.",
	errUnknownDownload: "خطای نامشخص در دریافت فایل.",
	sampleNotes: {
		"seed-video-mountain": "ویدیو نمونه تایم‌لپس کوهستان با قابلیت تغییر کیفیت پیش از ادامه دانلود",
		"seed-video-architecture": "مستند کوتاه معماری با امکان انتخاب کیفیت از 360p تا 4K یا فقط صوت",
		"seed-archive-bundle": "بسته نمونه فشرده ۴ مگابایتی برای آزمایش توقف و ادامه",
		"seed-guide-pdf": "دفترچه راهنمای فشرده برنامه در قالب PDF",
		"seed-ambient-audio": "فایل صوتی نمونه با فرمت استاندارد WAV"
	},
	sampleTitles: {
		"mountain-video": "ویدیو نمونه تایم‌لپس کوهستان",
		"architecture-video": "ویدیو مستند معماری ایرانی",
		"demo-bundle": "بسته نمونه فشرده (۴ مگابایت)",
		"guide-pdf": "دفترچه راهنمای PDF",
		"ambient-wav": "نمونه صوتی WAV",
		"diagram-svg": "دیاگرام برداری SVG"
	},
	statusLabels: {
		downloading: "در حال دانلود",
		paused: "متوقف‌شده",
		queued: "در صف انتظار",
		completed: "تکمیل‌شده",
		failed: "ناموفق"
	},
	allDownloadsLabel: "همه دانلودها",
	categoryLabels: {
		video: "ویدیو",
		audio: "صوتی",
		document: "اسناد",
		archive: "فشرده",
		software: "نرم‌افزار",
		image: "تصاویر",
		other: "سایر"
	},
	qualityLabels: {
		"2160p": {
			label: "4K Ultra HD (2160p)",
			shortLabel: "4K · 2160p",
			selectLabel: "4K · 2160p"
		},
		"1080p": {
			label: "Full HD (1080p)",
			shortLabel: "1080p HD",
			selectLabel: "1080p HD"
		},
		"720p": {
			label: "HD (720p)",
			shortLabel: "720p HD",
			selectLabel: "720p HD"
		},
		"480p": {
			label: "SD (480p)",
			shortLabel: "480p",
			selectLabel: "480p"
		},
		"360p": {
			label: "کیفیت کم (360p)",
			shortLabel: "360p",
			selectLabel: "360p"
		},
		audio: {
			label: "فقط صوت (MP3)",
			shortLabel: "فقط صوت",
			selectLabel: "Audio (MP3)"
		}
	},
	tabDownloads: "دانلودها",
	tabBrowser: "مرورگر",
	browserTitle: "مرورگر داخلی",
	browserBack: "قبلی",
	browserForward: "بعدی",
	browserReload: "بارگذاری مجدد",
	browserHome: "صفحه شروع",
	browserBookmarkAdd: "افزودن به نشانک‌ها",
	browserBookmarkRemove: "حذف از نشانک‌ها",
	browserAddressPlaceholder: "آدرس یک سایت عمومی را وارد کنید یا یکی از سایت‌های نمونه را باز نمایید...",
	browserAddressAria: "نوار آدرس مرورگر داخلی",
	browserGo: "برو",
	browserScanLinks: "اسکن لینک‌ها",
	browserScanning: "در حال بررسی...",
	browserOpenExternal: "باز کردن در تب جدید",
	browserGrabberBtn: (count) => `لینک‌ها (${count})`,
	browserGrabberTitle: "لینک‌های قابل دانلود شناسایی‌شده",
	browserGrabberEmpty: "هنوز فایل قابل دانلودی در این صفحه شناسایی نشده است. یکی از سایت‌های نمونه را باز کنید یا روی اسکن لینک‌ها بزنید.",
	browserDownloadBtn: "دانلود",
	browserDownloadAll: (count) => `دانلود همه (${count})`,
	browserStartHeading: "مرورگر داخلی و شکارچی لینک",
	browserStartSub: "سایت‌های عمومی یا پورتال‌های نمونه داخلی را مرور کنید و لینک مستقیم ویدیو، صوت و فایل‌ها را یک‌جا به صف دانلود بفرستید.",
	browserDemoSites: "پورتال‌های نمونه داخلی",
	browserBookmarksHeading: "نشانک‌های ذخیره‌شده",
	browserMediaHubTitle: "مرکز رسانه نمونه",
	browserMediaHubDesc: "مشاهده ویدیوهای نمونه با قابلیت انتخاب کیفیت از 360p تا 4K یا صوت و ارسال سریع به صف دانلود.",
	browserLibraryTitle: "کتابخانه فایل‌ها",
	browserLibraryDesc: "فهرست فایل‌های نمونه ZIP، راهنمای PDF و دیاگرام برداری آماده برای تست توقف و ادامه.",
	browserOpenSite: "باز کردن سایت",
	browserExternalNotice: "نمایش مستقیم و عمومی — برخی سایت‌ها اجازه نمایش داخل کادر را نمی‌دهند. برای یافتن فایل‌های مستقیم از اسکن لینک‌ها استفاده کنید یا در تب جدید باز نمایید. این برنامه فاقد VPN یا عبور از فیلترینگ است.",
	browserInvalidAddress: "لطفاً یک آدرس معتبر http یا https وارد کنید.",
	browserScopeNote: "فلاکس‌گت فقط سایت‌های مستقیم، عمومی و مجاز را باز می‌کند (بدون VPN، دور زدن فیلترینگ یا پراکسی باز).",
	browserScanResult: (count) => count > 0 ? `${count} لینک قابل دانلود شناسایی شد.` : "لینک فایل مستقیمی در این صفحه یافت نشد.",
	browserScanFailed: "امکان بررسی لینک‌های این صفحه وجود نداشت.",
	browserQueuedToast: (name) => `«${name}» به صف دانلود ارسال شد.`,
	browserQueuedAllToast: (count) => `${count} فایل به صف دانلود ارسال شدند.`,
	browserAddedBookmark: "نشانک ذخیره شد.",
	browserRemovedBookmark: "نشانک حذف شد.",
	browserBookmarkHome: "شروع",
	browserBookmarkMedia: "مرکز رسانه",
	browserBookmarkLibrary: "کتابخانه فایل",
	connectionsLabel: "تعداد اتصال هر دانلود",
	connectionsUnit: (n) => `${n} اتصال`,
	segmentsHeading: "نقشه بخش‌های هم‌زمان",
	segmentLabel: (n) => `بخش ${n}`,
	connectionsShort: (n) => `${n} اتصال`,
	tabTorrent: "تورنت / مگنت",
	magnetLabel: "لینک مگنت یا فایل .torrent",
	magnetPlaceholder: "magnet:?xt=urn:btih:...",
	parseMagnetBtn: "بررسی مگنت",
	uploadTorrentBtn: "بارگذاری .torrent",
	trySampleTorrentBtn: "تست با تورنت نمونه",
	torrentInfoHash: "شناسه هش (SHA-1)",
	torrentTrackersCount: (n) => `${n} ترکر`,
	torrentSelectFiles: "انتخاب فایل‌ها برای دانلود",
	torrentSelectAll: "انتخاب همه",
	torrentClearAll: "پاک کردن",
	torrentSelectedSummary: (selected, total) => `${selected} از ${total} انتخاب شده`,
	torrentWebNotice: "خواندن اطلاعات واقعی فایل .torrent، محاسبه هش SHA-1 و انتخاب فایل‌به‌فایل در مرورگر انجام می‌شود. انتقال مستقیم همتابه‌همتا (P2P) نیازمند برنامه دسکتاپ با سوکت UDP/TCP است (وب‌سیدهای HTTP مستقیم دانلود می‌شوند).",
	torrentAddBtn: "افزودن تورنت به لیست",
	torrentFilesShort: (selected, total) => `${selected}/${total} فایل`,
	torrentErrorEmpty: "ابتدا یک لینک مگنت یا فایل .torrent وارد کنید.",
	torrentQueuedToast: (name) => `اطلاعات تورنت «${name}» به لیست افزوده شد.`,
	schedulerTitle: "زمان‌بندی صف دانلود",
	schedulerBtn: "زمان‌بندی",
	schedulerActiveBadge: "فعال",
	schedulerEnable: "فعال‌سازی زمان‌بندی خودکار صف",
	schedulerEnableHint: "شروع خودکار دانلودهای در صف و توقف در ساعت مشخص.",
	schedulerStartTime: "ساعت شروع صف",
	schedulerStopEnable: "توقف دانلودهای فعال در ساعت مشخص",
	schedulerStopTime: "ساعت توقف",
	schedulerDaysLabel: "روزهای فعال",
	saveSchedule: "ذخیره زمان‌بندی",
	schedulerSavedToast: "زمان‌بندی صف ذخیره شد.",
	schedulerStartedToast: "صف دانلود مطابق زمان‌بندی آغاز شد.",
	schedulerStoppedToast: "زمان توقف رسید — دانلودهای فعال متوقف شدند.",
	weekdayShort: [
		"ی",
		"د",
		"س",
		"چ",
		"پ",
		"ج",
		"ش"
	],
	sha256Heading: "بررسی سلامت فایل (SHA-256)",
	sha256ComputeBtn: "محاسبه SHA-256",
	sha256Computing: "در حال محاسبه...",
	sha256ExpectedPlaceholder: "اختیاری: هش SHA-256 مورد انتظار را برای تطبیق وارد کنید",
	sha256Verified: "هش دقیقاً مطابقت دارد — فایل سالم است!",
	sha256Mismatch: "هش مطابقت ندارد — با مقدار مورد انتظار متفاوت است.",
	sha256Unavailable: "برای محاسبه SHA-256 فایل باید در همین نشست دریافت شده باشد.",
	includePersianSubLabel: "دانلود همراه با زیرنویس فارسی",
	subtitleBadgeFa: "زیرنویس فارسی",
	subtitleFormatLabel: "فرمت زیرنویس",
	subtitleDownloadOnly: "فقط زیرنویس",
	subtitleCustomUrlLabel: "لینک دلخواه زیرنویس فارسی (.srt / .vtt)",
	subtitleCustomUrlPlaceholder: "https://example.com/movie.fa.srt",
	subtitleQueuedToast: (name) => `فایل زیرنویس «${name}» به صف افزوده شد.`,
	videoAndSubQueuedToast: (videoName, format) => `«${videoName}» همراه با زیرنویس فارسی (.${format}) به صف اضافه شد.`,
	watchVideoBtn: "پخش",
	playerTitle: "پخش‌کننده داخلی ویدیو",
	playerPlay: "پخش",
	playerPause: "توقف",
	playerCcOn: "زیرنویس فارسی فعال",
	playerCcOff: "زیرنویس فارسی خاموش",
	playerDemoBadge: "پیش‌نمایش نمونه با زیرنویس زنده فارسی",
	playerNoExternalSub: "هنوز فایل زیرنویس فارسی برای این ویدیو شناسایی نشده است.",
	playerDownloadBtn: "دانلود ویدیو",
	subtitleTrackLabel: "زیرنویس",
	translatorSidebarBtn: "ترجمه به فارسی",
	translatorBtnShort: "ترجمه فارسی",
	translatorTitle: "ترجمه ویدیو و زیرنویس از هر زبان به فارسی",
	translatorSubtitle: "تشخیص خودکار زبان گفتار و تولید زیرنویس فارسی دقیق، طبیعی و بدون سانسور (.srt / .vtt).",
	translatorTabMedia: "ویدیو / صوت",
	translatorTabSubtitles: "فایل یا متن زیرنویس",
	translatorUploadMediaLabel: "انتخاب فایل ویدیو یا صوت",
	translatorUploadMediaHint: "MP4, MKV, WebM, MOV, AVI, MP3, WAV, M4A (تا ۴ گیگابایت — پردازش تکه‌تکه کل فیلم)",
	translatorOrUrlLabel: "یا وارد کردن لینک مستقیم عمومی",
	translatorMediaUrlPlaceholder: "https://example.com/clip.mp4",
	translatorUploadSubLabel: "آپلود فایل .srt یا .vtt",
	translatorSubTextLabel: "متن زیرنویس SRT یا WebVTT را وارد کنید",
	translatorSubTextPlaceholder: "1\n00:00:01,000 --> 00:00:04,000\nHello, welcome back to the show.",
	translatorSubUrlPlaceholder: "https://example.com/movie.en.srt",
	translatorStyleLabel: "سبک ترجمه",
	translatorStyleFaithful: "وفادار و بدون سانسور",
	translatorStyleFaithfulDesc: "ترجمه واقعی و کامل تمام دیالوگ‌ها، اصطلاحات و لحن گوینده بدون حذف یا تعدیل.",
	translatorStyleColloquial: "محاوره‌ای فیلم و سریال",
	translatorStyleColloquialDesc: "فارسی طبیعی و گفتاری مناسب فیلم، سریال، یوتیوب و پادکست.",
	translatorStyleFormal: "رسمی و مستند",
	translatorStyleFormalDesc: "فارسی معیار و دقیق مناسب مستند، آموزش و اخبار.",
	translatorRunBtn: "شروع ترجمه به فارسی",
	translatorRunningBtn: "در حال شنیدن و ترجمه...",
	translatorDetectedLabel: "زبان شناسایی‌شده",
	translatorCuesCount: (count) => `${count} خط`,
	translatorColOriginal: "متن اصلی",
	translatorColPersian: "ترجمه فارسی (قابل ویرایش)",
	translatorEmptyCues: "هیچ گفتار قابل تشخیصی در این فایل پیدا نشد.",
	translatorDownloadFileBtn: "ذخیره فایل",
	translatorSendToQueueBtn: "ارسال به صف دانلود",
	translatorApplyPlayerBtn: "نمایش روی پخش‌کننده",
	translatorCopyBtn: "کپی",
	translatorCopiedToast: "زیرنویس ترجمه‌شده کپی شد.",
	translatorQueuedToast: (name) => `فایل «${name}» به صف دانلود اضافه شد.`,
	translatorResetBtn: "ترجمه جدید",
	translatorFileTooLarge: "حجم فایل بیشتر از سقف مجاز ۴ گیگابایت است.",
	autoTranslatingToast: (name) => `در حال ترجمه خودکار زیرنویس فارسی برای «${name}»...`,
	autoTranslatedToast: (name, lang) => `زیرنویس فارسی (${lang} ← فارسی) برای «${name}» اضافه شد.`,
	autoTranslateFailedToast: (reason) => `ترجمه خودکار انجام نشد: ${reason}`,
	autoTranslatingPlayerBadge: "در حال ترجمه خودکار به فارسی...",
	autoTranslateReadyBadge: (lang) => `زیرنویس زنده فارسی (${lang} ← فارسی)`,
	autoTranslateHint: "اگر زیرنویس فارسی موجود نباشد، کل ویدیو (تا ۴ گیگابایت) به‌صورت خودکار ترجمه می‌شود.",
	jobPhaseUploading: "در حال ارسال ویدیو به سرور...",
	jobPhaseDownloading: "در حال دریافت جریان ویدیو...",
	jobPhaseProbing: "در حال بررسی صدای ویدیو و زیرنویس داخلی...",
	jobPhaseExtractingSubtitles: "در حال استخراج زیرنویس داخلی ویدیو...",
	jobPhaseExtractingAudio: "در حال استخراج و تکه‌بندی صدای ویدیو...",
	jobPhaseTranslating: (done, total) => total > 0 ? `در حال ترجمه بخش ${done} از ${total} به فارسی...` : "در حال ترجمه به فارسی...",
	jobEmbeddedSubNote: "استخراج‌شده از زیرنویس داخلی خود ویدیو",
	jobCancelBtn: "لغو پردازش"
};
function getTranslations(language) {
	return language === "fa" ? FA_TRANSLATIONS : EN_TRANSLATIONS;
}
function getDirection(language) {
	return language === "fa" ? "rtl" : "ltr";
}
// node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = Symbol.for("react.fragment");
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));
// src/components/Sidebar.tsx
var import_jsx_runtime = (/* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
})))();
var STATUS_ITEMS = [
	{
		id: "all",
		icon: Layers
	},
	{
		id: "downloading",
		icon: Download
	},
	{
		id: "paused",
		icon: CirclePause
	},
	{
		id: "queued",
		icon: Clock
	},
	{
		id: "completed",
		icon: CircleCheck
	},
	{
		id: "failed",
		icon: CircleAlert
	}
];
var CATEGORY_ITEMS = [
	{
		id: "video",
		icon: FilePlay
	},
	{
		id: "audio",
		icon: FileAudio
	},
	{
		id: "document",
		icon: FileText
	},
	{
		id: "archive",
		icon: FileArchive
	},
	{
		id: "software",
		icon: FileCode2
	},
	{
		id: "image",
		icon: FileImage
	},
	{
		id: "other",
		icon: FileBox
	}
];
function Sidebar({ stats, activeTab, statusFilter, categoryFilter, language, t, theme, scheduleEnabled, mobileOpen, onCloseMobile, onSelectTab, onSelectStatus, onSelectCategory, onOpenAddModal, onOpenTranslator, onOpenScheduler, onOpenSettings, onChangeLanguage, onToggleTheme }) {
	const getStatusCount = (id) => {
		switch (id) {
			case "all": return stats.total;
			case "downloading": return stats.active;
			case "paused": return stats.paused;
			case "queued": return stats.queued;
			case "completed": return stats.completed;
			case "failed": return stats.failed;
		}
	};
	const getStatusLabel = (id) => id === "all" ? t.allDownloadsLabel : t.statusLabels[id];
	const sidebarContent = /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "flex flex-col h-full bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between px-5 h-16 shrink-0 border-b border-slate-100 dark:border-slate-800/80",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "w-8 h-8 rounded-lg bg-teal-700 dark:bg-teal-600 flex items-center justify-center text-white shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
							viewBox: "0 0 24 24",
							className: "w-4.5 h-4.5",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "2.4",
							strokeLinecap: "round",
							strokeLinejoin: "round",
							"aria-hidden": "true",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("path", { d: "M12 4v11" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("path", { d: "m7.5 11.5 4.5 4.5 4.5-4.5" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("path", { d: "M5 19.5h14" })
							]
						})
					}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0",
						children: t.appName
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onCloseMobile,
					"aria-label": t.closeMenu,
					className: "lg:hidden p-2 -me-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "px-4 pt-4 pb-2 shrink-0 space-y-2",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => {
							onOpenAddModal();
							onCloseMobile();
						},
						className: "w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, {
							className: "w-4 h-4 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.newDownload })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							onSelectTab("browser");
							onCloseMobile();
						},
						className: `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm border transition-colors cursor-pointer whitespace-nowrap ${activeTab === "browser" ? "bg-teal-50 border-teal-200 text-teal-800 font-semibold dark:bg-teal-950/60 dark:border-teal-800 dark:text-teal-300" : "border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80"}`,
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Globe, {
								className: `w-4 h-4 shrink-0 ${activeTab === "browser" ? "text-teal-700 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserTitle })]
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => {
							onOpenTranslator();
							onCloseMobile();
						},
						className: "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:border-teal-400/70 transition-colors cursor-pointer whitespace-nowrap",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Languages, {
								className: "w-4 h-4 shrink-0 text-teal-600 dark:text-teal-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorSidebarBtn })]
						})
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("nav", {
				className: "flex-1 overflow-y-auto px-3 py-1.5 space-y-2.5",
				"aria-label": t.filtersNavLabel,
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
					className: "px-3 mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400",
					children: t.statusesHeading
				}), /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
					className: "space-y-0.5",
					children: STATUS_ITEMS.map(({ id, icon: Icon }) => {
						const isActive = activeTab === "downloads" && statusFilter === id && categoryFilter === "all";
						const count = getStatusCount(id);
						return /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => {
								onSelectTab("downloads");
								onSelectStatus(id);
								onSelectCategory("all");
								onCloseMobile();
							},
							className: `w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${isActive ? "bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"}`,
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
								className: "flex items-center gap-2.5 min-w-0",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, {
									className: `w-4 h-4 shrink-0 ${isActive ? "text-teal-700 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`,
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "truncate",
									children: getStatusLabel(id)
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								dir: "ltr",
								className: `text-xs font-mono tabular-nums shrink-0 ${isActive ? "text-teal-700 dark:text-teal-300" : "text-slate-400 dark:text-slate-500"}`,
								children: count
							})]
						}) }, id);
					})
				})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "pt-3 border-t border-slate-100 dark:border-slate-800/80",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "px-3 mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400",
						children: t.categoriesHeading
					}), /* @__PURE__ */ import_jsx_runtime.jsx("ul", {
						className: "space-y-0.5",
						children: CATEGORY_ITEMS.map(({ id, icon: Icon }) => {
							const isActive = activeTab === "downloads" && categoryFilter === id;
							const count = stats.byCategory[id];
							return /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => {
									onSelectTab("downloads");
									onSelectStatus("all");
									onSelectCategory(isActive ? "all" : id);
									onCloseMobile();
								},
								className: `w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer whitespace-nowrap ${isActive ? "bg-slate-100 text-slate-900 font-semibold dark:bg-slate-800 dark:text-slate-100" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "flex items-center gap-2.5 min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Icon, {
										className: `w-4 h-4 shrink-0 ${isActive ? "text-teal-700 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`,
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "truncate",
										children: t.categoryLabels[id]
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									dir: "ltr",
									className: "text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0",
									children: count
								})]
							}) }, id);
						})
					})]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "px-3 py-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1 shrink-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between gap-2 px-3 py-1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Globe, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.languageLabel })]
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700",
							role: "group",
							"aria-label": t.languageLabel,
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeLanguage("en"),
								"aria-pressed": language === "en",
								className: `px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${language === "en" ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"}`,
								children: "EN"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onChangeLanguage("fa"),
								"aria-pressed": language === "fa",
								className: `px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${language === "fa" ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs" : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"}`,
								style: { fontFamily: "\"Vazirmatn\", system-ui, sans-serif" },
								children: "فارسی"
							})]
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => {
							onOpenScheduler();
							onCloseMobile();
						},
						className: "w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(CalendarClock, {
								className: `w-4 h-4 shrink-0 ${scheduleEnabled ? "text-teal-600 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.schedulerBtn })]
						}), scheduleEnabled && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "px-1.5 py-0.5 rounded text-[10px] font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300",
							children: t.schedulerActiveBadge
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => {
							onOpenSettings();
							onCloseMobile();
						},
						className: "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Settings, {
							className: "w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.settings })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onToggleTheme,
						"aria-label": theme === "dark" ? t.switchToLight : t.switchToDark,
						className: "w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap",
						children: /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
							className: "flex items-center gap-2.5",
							children: [theme === "dark" ? /* @__PURE__ */ import_jsx_runtime.jsx(Sun, {
								className: "w-4 h-4 text-amber-400 shrink-0",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ import_jsx_runtime.jsx(Moon, {
								className: "w-4 h-4 text-slate-400 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: theme === "dark" ? t.lightMode : t.darkMode })]
						})
					})
				]
			})
		]
	});
	return /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("aside", {
		className: "hidden lg:block w-64 shrink-0 h-screen sticky top-0",
		children: sidebarContent
	}), mobileOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "lg:hidden fixed inset-0 z-50 flex",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.closeBackdrop,
			onClick: onCloseMobile,
			className: "fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
		}), /* @__PURE__ */ import_jsx_runtime.jsx("aside", {
			className: "relative w-72 max-w-[85vw] h-full shadow-2xl",
			children: sidebarContent
		})]
	})] });
}
// src/components/FileTypeIcon.tsx
function FileTypeIcon({ category, className = "w-5 h-5" }) {
	switch (category) {
		case "video": return /* @__PURE__ */ import_jsx_runtime.jsx(FilePlay, {
			className: `${className} text-rose-600 dark:text-rose-400`,
			"aria-hidden": "true"
		});
		case "audio": return /* @__PURE__ */ import_jsx_runtime.jsx(FileAudio, {
			className: `${className} text-amber-600 dark:text-amber-400`,
			"aria-hidden": "true"
		});
		case "document": return /* @__PURE__ */ import_jsx_runtime.jsx(FileText, {
			className: `${className} text-sky-600 dark:text-sky-400`,
			"aria-hidden": "true"
		});
		case "archive": return /* @__PURE__ */ import_jsx_runtime.jsx(FileArchive, {
			className: `${className} text-teal-600 dark:text-teal-400`,
			"aria-hidden": "true"
		});
		case "software": return /* @__PURE__ */ import_jsx_runtime.jsx(FileCode2, {
			className: `${className} text-slate-700 dark:text-slate-300`,
			"aria-hidden": "true"
		});
		case "image": return /* @__PURE__ */ import_jsx_runtime.jsx(FileImage, {
			className: `${className} text-emerald-600 dark:text-emerald-400`,
			"aria-hidden": "true"
		});
		default: return /* @__PURE__ */ import_jsx_runtime.jsx(FileBox, {
			className: `${className} text-slate-500 dark:text-slate-400`,
			"aria-hidden": "true"
		});
	}
}
function getCategoryIconBg(category) {
	switch (category) {
		case "video": return "bg-rose-50 dark:bg-rose-950/60";
		case "audio": return "bg-amber-50 dark:bg-amber-950/60";
		case "document": return "bg-sky-50 dark:bg-sky-950/60";
		case "archive": return "bg-teal-50 dark:bg-teal-950/60";
		case "software": return "bg-slate-100 dark:bg-slate-800";
		case "image": return "bg-emerald-50 dark:bg-emerald-950/60";
		default: return "bg-slate-100 dark:bg-slate-800";
	}
}
// src/components/DownloadRow.tsx
function getStatusColorClass(status) {
	switch (status) {
		case "downloading": return "text-teal-700 dark:text-teal-400";
		case "completed": return "text-emerald-700 dark:text-emerald-400";
		case "paused": return "text-amber-700 dark:text-amber-400";
		case "failed": return "text-rose-700 dark:text-rose-400";
		default: return "text-slate-500 dark:text-slate-400";
	}
}
function getProgressBarColor(status) {
	switch (status) {
		case "downloading": return "bg-teal-600 dark:bg-teal-500";
		case "completed": return "bg-emerald-600 dark:bg-emerald-500";
		case "paused": return "bg-amber-500 dark:bg-amber-400";
		case "failed": return "bg-rose-600 dark:bg-rose-500";
		default: return "bg-slate-400 dark:bg-slate-500";
	}
}
function DownloadRow({ item, selected, language, t, onToggleSelect, onPause, onResume, onRetry, onSaveFile, onInspect, onDelete, onChangeQuality }) {
	const progress = item.status === "completed" ? 100 : calculateProgress(item.downloadedBytes, item.totalBytes);
	const host = getDisplayHost(item.url, item.isSample, language);
	const statusText = t.statusLabels[item.status];
	const isIndeterminate = item.status === "downloading" && !item.totalBytes;
	const canChangeQuality = item.category === "video" && Boolean(onChangeQuality) && (item.status === "paused" || item.status === "queued" || item.status === "failed");
	const activeQuality = item.videoQuality ?? "1080p";
	const qualityText = t.qualityLabels[activeQuality];
	const hasMultipleSegments = Boolean(item.segments && item.segments.length > 1 && item.status !== "completed");
	const torrentSelectedCount = item.torrentMeta ? item.torrentMeta.files.filter((f) => f.selected).length : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: `group grid grid-cols-1 md:grid-cols-[32px_minmax(0,1fr)_122px_175px_100px_128px] gap-3 md:gap-4 items-center px-4 py-3.5 transition-colors border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 ${selected ? "bg-teal-50/60 dark:bg-teal-950/25" : "hover:bg-slate-50/90 dark:hover:bg-slate-800/40"}`,
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx("div", {
				className: "hidden md:flex items-center justify-center",
				children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
					type: "checkbox",
					checked: selected,
					onChange: () => onToggleSelect(item.id),
					"aria-label": t.selectItemAria(item.filename),
					className: "w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-500 cursor-pointer accent-teal-700"
				})
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-start md:items-center gap-3 min-w-0",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "md:hidden pt-2.5",
						children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "checkbox",
							checked: selected,
							onChange: () => onToggleSelect(item.id),
							"aria-label": t.selectItemAria(item.filename),
							className: "w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-500 cursor-pointer accent-teal-700"
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onInspect(item.id),
						className: `w-10 h-10 rounded-lg shrink-0 flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.03] ${getCategoryIconBg(item.category)}`,
						"aria-label": t.viewDetailsAria(item.filename),
						children: /* @__PURE__ */ import_jsx_runtime.jsx(FileTypeIcon, {
							category: item.category,
							className: "w-5 h-5"
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0 flex-1",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => onInspect(item.id),
								title: item.filename,
								className: "block max-w-full text-start text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 truncate cursor-pointer transition-colors",
								dir: "ltr",
								children: item.filename
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.categoryLabels[item.category] }),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										dir: "ltr",
										className: "truncate max-w-[160px]",
										children: host
									}),
									item.category === "video" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										"aria-hidden": "true",
										children: "·"
									}), canChangeQuality ? /* @__PURE__ */ import_jsx_runtime.jsx("select", {
										value: activeQuality,
										onChange: (e) => onChangeQuality?.(item.id, e.target.value),
										"aria-label": t.selectQualityAria(item.filename),
										dir: "ltr",
										className: "px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-800 dark:text-teal-300 hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer",
										children: VIDEO_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: opt.id,
											children: t.qualityLabels[opt.id].selectLabel
										}, opt.id))
									}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-medium text-teal-700 dark:text-teal-400",
										children: qualityText.shortLabel
									})] }),
									item.torrentMeta && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums",
										children: t.torrentFilesShort(torrentSelectedCount, item.torrentMeta.files.length)
									})] }),
									item.connections && item.connections > 1 && item.status !== "completed" && !item.torrentMeta && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] text-slate-500 dark:text-slate-400 tabular-nums",
										children: t.connectionsShort(item.connections)
									})] }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											"aria-hidden": "true",
											children: "·"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: formatDateLocale(item.createdAt, language) })]
									})
								]
							}),
							item.status === "failed" && item.errorMessage && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "mt-1 text-xs text-rose-600 dark:text-rose-400 truncate",
								children: item.errorMessage
							})
						]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex md:flex-col items-center md:items-start justify-between gap-1 text-xs",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
					className: "md:hidden text-slate-500 dark:text-slate-400",
					children: t.sizeMobileLabel
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "text-slate-700 dark:text-slate-300 whitespace-nowrap",
					children: item.status === "completed" && item.totalBytes ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						dir: "ltr",
						className: "inline-block font-mono tabular-nums",
						children: formatBytes(item.totalBytes, 1, language)
					}) : item.totalBytes !== null ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						dir: "ltr",
						className: "inline-block font-mono tabular-nums",
						children: `${formatBytes(item.downloadedBytes, 1, language)} / ${formatBytes(item.totalBytes, 1, language)}`
					}) : /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
						className: "inline-flex items-center gap-1",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								dir: "ltr",
								className: "inline-block font-mono tabular-nums",
								children: formatBytes(item.downloadedBytes, 1, language)
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-slate-400",
								children: "/"
							}),
							/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.unknownSize })
						]
					})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex flex-col gap-1.5 w-full",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between gap-2 text-xs",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: `font-medium whitespace-nowrap ${getStatusColorClass(item.status)}`,
						children: statusText
					}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						dir: "ltr",
						className: "font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200",
						children: isIndeterminate ? t.unknownSize : `${progress.toFixed(item.status === "completed" ? 0 : 1)}%`
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden",
					role: "progressbar",
					"aria-valuenow": isIndeterminate ? void 0 : Math.round(progress),
					"aria-valuemin": 0,
					"aria-valuemax": 100,
					"aria-label": t.progressAria(item.filename),
					children: hasMultipleSegments && item.segments ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "flex h-full w-full gap-px",
						dir: "ltr",
						children: item.segments.map((seg) => {
							const segPct = getSegmentProgress(seg);
							return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "flex-1 h-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden",
								children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: `h-full transition-[width] duration-150 ${seg.status === "done" ? "bg-emerald-500" : seg.status === "error" ? "bg-rose-500" : item.status === "paused" ? "bg-amber-500 dark:bg-amber-400" : "bg-teal-600 dark:bg-teal-500"}`,
									style: { width: `${segPct}%` }
								})
							}, seg.index);
						})
					}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: `h-full rounded-full transition-[width] duration-150 ${getProgressBarColor(item.status)} ${isIndeterminate ? "w-1/3 animate-pulse" : ""}`,
						style: isIndeterminate ? void 0 : { width: `${progress}%` }
					})
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex md:flex-col items-center md:items-start justify-between gap-0.5 text-xs",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "md:hidden text-slate-500 dark:text-slate-400",
						children: t.speedMobileLabel
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("span", {
						dir: "ltr",
						className: `font-mono tabular-nums ${item.status === "downloading" ? "text-slate-900 dark:text-slate-100 font-medium" : "text-slate-400 dark:text-slate-500"}`,
						children: item.status === "downloading" ? formatSpeed(item.speedBps) : "—"
					}),
					item.status === "downloading" && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
						className: "text-[11px] text-slate-500 dark:text-slate-400 tabular-nums",
						children: item.etaSeconds !== null ? `${t.etaPrefix}${formatEta(item.etaSeconds, language)}` : t.calculatingEta
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-end gap-1 pt-1 md:pt-0",
				children: [
					item.status === "downloading" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onPause(item.id),
						title: t.pause,
						"aria-label": t.pauseAria(item.filename),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/60 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-4 h-4" })
					}),
					(item.status === "paused" || item.status === "queued") && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onResume(item.id),
						disabled: Boolean(item.torrentMeta && !item.torrentMeta.webSeedUrl),
						title: item.downloadedBytes > 0 ? t.resumeAction : t.startAction,
						"aria-label": t.resumeAria(item.filename, item.downloadedBytes > 0),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-teal-700 hover:bg-teal-50 disabled:opacity-40 disabled:cursor-not-allowed dark:text-teal-400 dark:hover:bg-teal-950/60 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4" })
					}),
					item.status === "failed" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onRetry(item.id),
						title: t.retryTitle,
						"aria-label": t.retryAria(item.filename),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4 h-4" })
					}),
					item.status === "completed" && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onSaveFile(item),
						title: t.saveTitle,
						"aria-label": t.saveAria(item.filename),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onInspect(item.id),
						title: t.detailsTitle,
						"aria-label": t.detailsAria(item.filename),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Info, { className: "w-4 h-4" })
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => onDelete(item.id),
						title: t.deleteTitle,
						"aria-label": t.deleteAria(item.filename),
						className: "w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-500 dark:hover:text-rose-400 dark:hover:bg-rose-950/50 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
					})
				]
			})
		]
	});
}
// src/components/SpeedSparkline.tsx
function SpeedSparkline({ samples, t, className = "" }) {
	const gradientId = import_react.useId();
	const width = 260;
	const height = 44;
	const data = samples.length >= 2 ? samples : [0, 0];
	const maxVal = Math.max(...data, 131072);
	const stepX = width / (data.length - 1);
	const linePath = data.map((val, idx) => {
		return {
			x: idx * stepX,
			y: 40 - Math.max(0, Math.min(1, val / maxVal)) * 36
		};
	}).map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
	const areaPath = `${linePath} L ${width.toFixed(1)} ${height} L 0 ${height} Z`;
	const peak = Math.max(...data, 0);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: `flex flex-col gap-1 ${className}`,
		children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400",
			children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.speedChartLabel }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
				className: "text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap",
				children: peak > 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.peakLabel }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
					dir: "ltr",
					className: "inline-block font-mono tabular-nums",
					children: formatSpeed(peak)
				})] }) : /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.readyToReceive })
			})]
		}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
			className: "w-full h-11 overflow-hidden",
			children: /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
				viewBox: `0 0 ${width} ${height}`,
				preserveAspectRatio: "none",
				className: "w-full h-full",
				role: "img",
				"aria-label": t.speedChartAria,
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsx("defs", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("linearGradient", {
						id: gradientId,
						x1: "0",
						y1: "0",
						x2: "0",
						y2: "1",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("stop", {
							offset: "0%",
							stopColor: "#0D9488",
							stopOpacity: "0.22"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("stop", {
							offset: "100%",
							stopColor: "#0D9488",
							stopOpacity: "0.01"
						})]
					}) }),
					/* @__PURE__ */ import_jsx_runtime.jsx("line", {
						x1: "0",
						y1: 40,
						x2: width,
						y2: 40,
						stroke: "currentColor",
						strokeOpacity: "0.12",
						strokeWidth: "1"
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: areaPath,
						fill: `url(#${gradientId})`
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("path", {
						d: linePath,
						fill: "none",
						stroke: "#0D9488",
						strokeWidth: "2",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					})
				]
			})
		})]
	});
}
// src/utils/subtitles.ts
function formatTimestampSrt(seconds) {
	const totalMs = Math.round(Math.max(0, Number.isFinite(seconds) ? seconds : 0) * 1e3);
	const hours = Math.floor(totalMs / 36e5);
	const minutes = Math.floor(totalMs % 36e5 / 6e4);
	const secs = Math.floor(totalMs % 6e4 / 1e3);
	const ms = totalMs % 1e3;
	return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}
function formatTimestampVtt(seconds) {
	return formatTimestampSrt(seconds).replace(",", ".");
}
function buildSrtContent(cues) {
	return cues.map((cue, idx) => `${idx + 1}\n${formatTimestampSrt(cue.startSec)} --> ${formatTimestampSrt(cue.endSec)}\n${cue.text}\n`).join("\n");
}
function buildVttContent(cues) {
	return `WEBVTT\n\n${cues.map((cue) => `${formatTimestampVtt(cue.startSec)} --> ${formatTimestampVtt(cue.endSec)}\n${cue.text}\n`).join("\n")}`;
}
function parseTimestampToken(token) {
	const normalized = token.trim().replace(",", ".");
	const parts = normalized.split(":");
	if (parts.length === 3) {
		const h = Number.parseFloat(parts[0]) || 0;
		const m = Number.parseFloat(parts[1]) || 0;
		const s = Number.parseFloat(parts[2]) || 0;
		return h * 3600 + m * 60 + s;
	}
	if (parts.length === 2) {
		const m = Number.parseFloat(parts[0]) || 0;
		const s = Number.parseFloat(parts[1]) || 0;
		return m * 60 + s;
	}
	return Number.parseFloat(normalized) || 0;
}
function parseWebVttCues(rawText) {
	const blocks = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split(/\n{2,}/);
	const cues = [];
	let idx = 1;
	for (const block of blocks) {
		const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
		if (lines.length === 0) continue;
		if (lines[0].toUpperCase().startsWith("WEBVTT") || lines[0].startsWith("NOTE")) continue;
		const timingLineIdx = lines.findIndex((l) => l.includes("-->"));
		if (timingLineIdx === -1) continue;
		const timingMatch = lines[timingLineIdx].match(/^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})/);
		if (!timingMatch) continue;
		const text = lines.slice(timingLineIdx + 1).join("\n").trim();
		if (!text) continue;
		cues.push({
			index: idx,
			startSec: parseTimestampToken(timingMatch[1]),
			endSec: parseTimestampToken(timingMatch[2]),
			text
		});
		idx += 1;
	}
	return cues;
}
function getActiveSubtitleCue(cues, currentTimeSec) {
	for (const cue of cues) if (currentTimeSec >= cue.startSec && currentTimeSec <= cue.endSec) return cue;
	return null;
}
function buildSubtitleFilename(videoFilename, lang = "fa", format = "srt") {
	return `${videoFilename.replace(/\.[^.]+$/, "") || "video"}.${lang.replace(/[^a-zA-Z0-9_-]/g, "") || "fa"}.${format === "vtt" ? "vtt" : "srt"}`;
}
function buildSampleSubtitleUrl(sampleId, format = "srt") {
	const ext = format === "vtt" ? "vtt" : "srt";
	return `/api/subtitle/${encodeURIComponent(sampleId)}?lang=fa&format=${ext}`;
}
function formatPlaybackTime(seconds) {
	const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
	const mins = Math.floor(safe / 60);
	const secs = safe % 60;
	return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
// src/components/AddDownloadModal.tsx
var CATEGORIES = [
	"video",
	"audio",
	"document",
	"archive",
	"software",
	"image",
	"other"
];
var CONNECTION_PRESETS = [
	1,
	2,
	4,
	8,
	16,
	32
];
function AddDownloadModal({ open, initialTab = "single", initialUrl = "", defaultVideoQuality, defaultConnections, language, t, samples, onClose, onAddSingle, onAutoTranslateVideo, onAddBatch, onAddTorrent }) {
	const [tab, setTab] = import_react.useState(initialTab);
	const [url, setUrl] = import_react.useState(initialUrl);
	const [filename, setFilename] = import_react.useState("");
	const [category, setCategory] = import_react.useState("other");
	const [videoQuality, setVideoQuality] = import_react.useState(defaultVideoQuality);
	const [connections, setConnections] = import_react.useState(defaultConnections);
	const [baseSizeBytes, setBaseSizeBytes] = import_react.useState(null);
	const [includePersianSub, setIncludePersianSub] = import_react.useState(true);
	const [subtitleFormat, setSubtitleFormat] = import_react.useState("srt");
	const [customSubUrl, setCustomSubUrl] = import_react.useState("");
	const [startImmediately, setStartImmediately] = import_react.useState(true);
	const [probing, setProbing] = import_react.useState(false);
	const [probeInfo, setProbeInfo] = import_react.useState(null);
	const [error, setError] = import_react.useState(null);
	const [batchText, setBatchText] = import_react.useState("");
	const [magnetInput, setMagnetInput] = import_react.useState("");
	const [torrentMeta, setTorrentMeta] = import_react.useState(null);
	const [parsingTorrent, setParsingTorrent] = import_react.useState(false);
	const fileInputRef = import_react.useRef(null);
	import_react.useEffect(() => {
		if (!open) return;
		setTab(initialTab);
		setUrl(initialTab === "torrent" ? "" : initialUrl);
		setMagnetInput(initialTab === "torrent" ? initialUrl : "");
		setFilename(initialTab !== "torrent" && initialUrl ? extractFilenameFromUrl(initialUrl) : "");
		setCategory(initialTab !== "torrent" && initialUrl ? inferCategory(extractFilenameFromUrl(initialUrl)) : "other");
		setVideoQuality(defaultVideoQuality);
		setConnections(defaultConnections);
		setBaseSizeBytes(null);
		setIncludePersianSub(true);
		setSubtitleFormat("srt");
		setCustomSubUrl("");
		setProbeInfo(null);
		setError(null);
		setBatchText("");
		setTorrentMeta(null);
		if (initialTab === "torrent" && initialUrl.trim().toLowerCase().startsWith("magnet:?")) {
			const parsed = parseMagnetUri(initialUrl);
			if (parsed.ok) setTorrentMeta(parsed.meta);
			else setError(parsed.error);
		}
	}, [
		open,
		initialTab,
		initialUrl,
		defaultVideoQuality,
		defaultConnections
	]);
	import_react.useEffect(() => {
		if (!open) return;
		const handleKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", handleKey);
		return () => window.removeEventListener("keydown", handleKey);
	}, [open, onClose]);
	const parsedBatch = import_react.useMemo(() => parseBatchUrls(batchText), [batchText]);
	const torrentSelectedCount = import_react.useMemo(() => torrentMeta ? torrentMeta.files.filter((f) => f.selected).length : 0, [torrentMeta]);
	const torrentSelectedBytes = import_react.useMemo(() => torrentMeta ? sumSelectedTorrentBytes(torrentMeta.files) : 0, [torrentMeta]);
	if (!open) return null;
	const handleProbe = async (targetUrl) => {
		const localCheck = isValidDownloadUrl((targetUrl ?? url).trim(), language);
		if (!localCheck.ok || !localCheck.normalized) {
			setError(localCheck.error || t.errInvalidLink);
			setProbeInfo(null);
			return;
		}
		setError(null);
		setProbing(true);
		try {
			const res = await fetch("/api/probe", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ url: localCheck.normalized })
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setProbeInfo(null);
				setError(data.error || t.probeFailed);
				return;
			}
			setProbeInfo(data);
			setUrl(data.finalUrl);
			setFilename(data.filename);
			setCategory(data.category);
			if (data.category === "video" && data.contentLength) setBaseSizeBytes(data.contentLength);
		} catch {
			setError(t.probeNetworkError);
		} finally {
			setProbing(false);
		}
	};
	const handleSelectQuality = (nextQuality) => {
		setVideoQuality(nextQuality);
		if (filename) setFilename(applyQualityToFilename(filename, nextQuality));
		if (url.startsWith("/api/sample/")) setUrl(updateUrlQuality(url, nextQuality));
	};
	const handleSingleSubmit = (e) => {
		e.preventDefault();
		const check = isValidDownloadUrl(url, language);
		if (!check.ok || !check.normalized) {
			setError(check.error || t.errInvalidLink);
			return;
		}
		const isVideo = category === "video";
		const qualityMeta = getVideoQualityMeta(videoQuality);
		const rawName = sanitizeFilename(filename.trim() || extractFilenameFromUrl(check.normalized));
		const finalName = isVideo ? applyQualityToFilename(rawName, videoQuality) : rawName;
		const isSample = check.normalized.startsWith("/api/sample/");
		const finalUrl = isVideo && isSample ? updateUrlQuality(check.normalized, videoQuality) : check.normalized;
		const estimatedBytes = isVideo && baseSizeBytes ? estimateVideoSizeForQuality(baseSizeBytes, videoQuality) : probeInfo?.contentLength ?? null;
		onAddSingle({
			url: finalUrl,
			filename: finalName,
			category,
			mimeType: isVideo ? qualityMeta.mimeType : probeInfo?.contentType || "application/octet-stream",
			totalBytes: estimatedBytes,
			supportsRange: probeInfo?.supportsRange ?? isSample,
			startImmediately,
			isSample,
			videoQuality: isVideo ? videoQuality : void 0,
			baseSizeBytes: isVideo ? baseSizeBytes : void 0,
			connections
		});
		if (isVideo && includePersianSub) {
			const sampleMatch = finalUrl.match(/\/api\/sample\/([^/?#]+)/i);
			const customRaw = customSubUrl.trim();
			if (isSample && sampleMatch?.[1]) onAddSingle({
				url: buildSampleSubtitleUrl(sampleMatch[1], subtitleFormat),
				filename: buildSubtitleFilename(finalName, "fa", subtitleFormat),
				category: "document",
				mimeType: subtitleFormat === "vtt" ? "text/vtt" : "application/x-subrip",
				totalBytes: null,
				supportsRange: true,
				startImmediately,
				isSample: true,
				connections: 1
			});
			else if (customRaw) {
				const subCheck = isValidDownloadUrl(customRaw, language);
				if (subCheck.ok && subCheck.normalized) {
					if (/[._-](fa|per|fas|farsi|persian)(?:[._-]|$)/i.test(subCheck.normalized) || !onAutoTranslateVideo) onAddSingle({
						url: subCheck.normalized,
						filename: buildSubtitleFilename(finalName, "fa", subtitleFormat),
						category: "document",
						mimeType: subtitleFormat === "vtt" ? "text/vtt" : "application/x-subrip",
						totalBytes: null,
						supportsRange: false,
						startImmediately,
						isSample: false,
						connections: 1
					});
					else onAutoTranslateVideo({
						mediaUrl: finalUrl,
						subtitleUrl: subCheck.normalized,
						filename: finalName,
						format: subtitleFormat,
						startImmediately
					});
				}
			} else if (onAutoTranslateVideo && /^https?:\/\//i.test(finalUrl)) onAutoTranslateVideo({
				mediaUrl: finalUrl,
				filename: finalName,
				format: subtitleFormat,
				startImmediately
			});
		}
		onClose();
	};
	const handleBatchSubmit = (e) => {
		e.preventDefault();
		if (parsedBatch.valid.length === 0) {
			setError(t.batchErrorEmpty);
			return;
		}
		onAddBatch(parsedBatch.valid, startImmediately);
		onClose();
	};
	const handleInspectMagnet = () => {
		const res = parseMagnetUri(magnetInput);
		if (!res.ok) {
			setTorrentMeta(null);
			setError(res.error);
			return;
		}
		setError(null);
		setTorrentMeta(res.meta);
	};
	const handleTorrentFileChange = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setParsingTorrent(true);
		setError(null);
		try {
			const buf = await file.arrayBuffer();
			const res = await parseTorrentBytes(new Uint8Array(buf));
			if (!res.ok) {
				setTorrentMeta(null);
				setError(res.error);
				return;
			}
			setTorrentMeta(res.meta);
		} catch {
			setError(t.torrentErrorEmpty);
		} finally {
			setParsingTorrent(false);
		}
	};
	const handleLoadSampleTorrent = async () => {
		setParsingTorrent(true);
		setError(null);
		try {
			const res = await parseTorrentBytes(buildSampleTorrentBytes());
			if (res.ok) setTorrentMeta(res.meta);
			else setError(res.error);
		} finally {
			setParsingTorrent(false);
		}
	};
	const handleToggleTorrentEntry = (idx) => {
		setTorrentMeta((prev) => {
			if (!prev) return prev;
			return {
				...prev,
				files: prev.files.map((f, i) => i === idx ? {
					...f,
					selected: !f.selected
				} : f)
			};
		});
	};
	const handleSetAllTorrentEntries = (selected) => {
		setTorrentMeta((prev) => {
			if (!prev) return prev;
			return {
				...prev,
				files: prev.files.map((f) => ({
					...f,
					selected
				}))
			};
		});
	};
	const handleTorrentSubmit = (e) => {
		e.preventDefault();
		if (!torrentMeta) {
			setError(t.torrentErrorEmpty);
			return;
		}
		onAddTorrent(torrentMeta);
		onClose();
	};
	const handlePickSample = (sample) => {
		const isVideo = sample.category === "video";
		const selectedQ = videoQuality;
		const nextUrl = isVideo ? updateUrlQuality(sample.url, selectedQ) : sample.url;
		const nextName = isVideo ? applyQualityToFilename(sample.filename, selectedQ) : sample.filename;
		const nextSize = isVideo ? estimateVideoSizeForQuality(sample.sizeBytes, selectedQ) : sample.sizeBytes;
		setUrl(nextUrl);
		setFilename(nextName);
		setCategory(sample.category);
		setBaseSizeBytes(isVideo ? sample.sizeBytes : null);
		setError(null);
		setProbeInfo({
			ok: true,
			finalUrl: nextUrl,
			filename: nextName,
			contentType: isVideo ? getVideoQualityMeta(selectedQ).mimeType : sample.mimeType,
			contentLength: nextSize,
			supportsRange: true,
			category: sample.category
		});
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "add-download-title",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.closeModal,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-900/55 backdrop-blur-[1px]"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						id: "add-download-title",
						className: "text-base font-bold text-slate-900 dark:text-slate-100",
						children: t.addModalTitle
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t.closeAddModalAria,
						className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "px-6 pt-4 shrink-0",
					children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80",
						role: "tablist",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": tab === "single",
								onClick: () => {
									setTab("single");
									setError(null);
								},
								className: `flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${tab === "single" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Link2, {
									className: "w-3.5 h-3.5 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "truncate",
									children: t.tabSingle
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": tab === "batch",
								onClick: () => {
									setTab("batch");
									setError(null);
								},
								className: `flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${tab === "batch" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(ListPlus, {
									className: "w-3.5 h-3.5 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "truncate",
									children: t.tabBatch
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": tab === "torrent",
								onClick: () => {
									setTab("torrent");
									setError(null);
								},
								className: `flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${tab === "torrent" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Magnet, {
									className: "w-3.5 h-3.5 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "truncate",
									children: t.tabTorrent
								})]
							})
						]
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "overflow-y-auto flex-1",
					children: [
						tab === "single" && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							onSubmit: handleSingleSubmit,
							className: "px-6 pt-5 pb-0 space-y-3.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "single-url-input",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.singleUrlLabel
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "single-url-input",
											type: "text",
											dir: "ltr",
											value: url,
											onChange: (e) => {
												const val = e.target.value;
												if (val.trim().toLowerCase().startsWith("magnet:?")) {
													setTab("torrent");
													setMagnetInput(val);
													const parsed = parseMagnetUri(val);
													if (parsed.ok) {
														setTorrentMeta(parsed.meta);
														setError(null);
													} else setError(parsed.error);
													return;
												}
												setUrl(val);
												setError(null);
												setProbeInfo(null);
												if (!filename && val.trim().startsWith("http")) {
													const guessed = extractFilenameFromUrl(val.trim());
													setFilename(guessed);
													setCategory(inferCategory(guessed));
												}
											},
											placeholder: "https://example.com/archive.zip",
											className: "flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => void handleProbe(),
											disabled: probing,
											className: "px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors",
											children: [probing ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
												className: "w-3.5 h-3.5 animate-spin",
												"aria-hidden": "true"
											}) : /* @__PURE__ */ import_jsx_runtime.jsx(Search, {
												className: "w-3.5 h-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.checkLink })]
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "mt-1.5 text-[11px] text-slate-500 dark:text-slate-400",
										children: t.singleUrlHint
									})
								] }),
								error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									role: "alert",
									className: "flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleAlert, {
										className: "w-4 h-4 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: error })]
								}),
								probeInfo && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-2 text-emerald-800 dark:text-emerald-300 min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleCheck, {
											className: "w-4 h-4 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "font-medium truncate",
											children: t.probeSuccess
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 shrink-0 text-xs",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "font-mono tabular-nums",
												children: formatBytes(probeInfo.contentLength, 1, language)
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: probeInfo.supportsRange ? t.resumableShort : t.nonResumableShort })
										]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "single-filename-input",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.saveFilenameLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "single-filename-input",
										type: "text",
										dir: "ltr",
										value: filename,
										onChange: (e) => setFilename(e.target.value),
										placeholder: "file.zip",
										className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
									})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "single-category-select",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.categoryLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
										id: "single-category-select",
										value: category,
										onChange: (e) => setCategory(e.target.value),
										className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer",
										children: CATEGORIES.map((cat) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: cat,
											children: t.categoryLabels[cat]
										}, cat))
									})] })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
										children: t.connectionsLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] font-semibold text-teal-700 dark:text-teal-400 tabular-nums",
										children: t.connectionsUnit(connections)
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-6 gap-1.5",
									role: "group",
									"aria-label": t.connectionsLabel,
									dir: "ltr",
									children: CONNECTION_PRESETS.map((preset) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										"aria-pressed": connections === preset,
										onClick: () => setConnections(preset),
										className: `py-1.5 rounded-md text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${connections === preset ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
										children: preset
									}, preset))
								})] }),
								category === "video" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pt-2 border-t border-slate-100 dark:border-slate-800",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between mb-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
												children: t.videoQualityHeading
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "text-[11px] font-mono text-slate-500 dark:text-slate-400",
												children: getVideoQualityMeta(videoQuality).resolution
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "grid grid-cols-2 sm:grid-cols-3 gap-2",
											role: "radiogroup",
											"aria-label": t.videoQualityAria,
											children: VIDEO_QUALITY_OPTIONS.map((opt) => {
												const isSelected = videoQuality === opt.id;
												const estSize = estimateVideoSizeForQuality(baseSizeBytes, opt.id);
												return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
													type: "button",
													role: "radio",
													"aria-checked": isSelected,
													onClick: () => handleSelectQuality(opt.id),
													className: `px-3 py-2 rounded-lg border text-start transition-colors cursor-pointer ${isSelected ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200" : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400"}`,
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "block text-xs font-semibold whitespace-nowrap",
														children: t.qualityLabels[opt.id].shortLabel
													}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
														className: "mt-0.5 flex items-center justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400",
														children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
															dir: "ltr",
															className: "font-mono",
															children: opt.resolution
														}), estSize !== null && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
															dir: "ltr",
															className: "font-mono tabular-nums",
															children: formatBytes(estSize, 1, language)
														})]
													})]
												}, opt.id);
											})
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
													className: "flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
														type: "checkbox",
														checked: includePersianSub,
														onChange: (e) => setIncludePersianSub(e.target.checked),
														className: "w-4 h-4 rounded accent-teal-700 cursor-pointer"
													}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.includePersianSubLabel })]
												}), includePersianSub && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
													className: "flex items-center gap-1",
													dir: "ltr",
													children: ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														"aria-pressed": subtitleFormat === fmt,
														onClick: () => setSubtitleFormat(fmt),
														className: `px-2 py-0.5 rounded text-[11px] font-mono font-semibold border cursor-pointer ${subtitleFormat === fmt ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}`,
														children: `.${fmt}`
													}, fmt))
												})]
											}), includePersianSub && !url.startsWith("/api/sample/") && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "space-y-1.5",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
													type: "text",
													dir: "ltr",
													value: customSubUrl,
													onChange: (e) => setCustomSubUrl(e.target.value),
													"aria-label": t.subtitleCustomUrlLabel,
													placeholder: t.subtitleCustomUrlPlaceholder,
													className: "w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "text-[11px] text-slate-500 dark:text-slate-400",
													children: t.autoTranslateHint
												})]
											})]
										})
									]
								}),
								samples.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "pt-2 border-t border-slate-100 dark:border-slate-800",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2",
										children: t.samplesHint
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "flex flex-wrap gap-1.5",
										children: samples.map((sample) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => handlePickSample(sample),
											className: "px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 text-[11px] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer",
											children: t.sampleTitles[sample.id] ?? sample.titleFa
										}, sample.id))
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
									className: "flex items-center gap-2.5 pt-1 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "checkbox",
										checked: startImmediately,
										onChange: (e) => setStartImmediately(e.target.checked),
										className: "w-4 h-4 rounded accent-teal-700 cursor-pointer"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.startImmediatelyLabel })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "sticky bottom-0 -mx-6 px-6 py-3.5 mt-2 bg-white dark:bg-slate-900 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: onClose,
										className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
										children: t.cancel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "submit",
										className: "px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer",
										children: t.addToDownloads
									})]
								})
							]
						}),
						tab === "batch" && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							onSubmit: handleBatchSubmit,
							className: "p-6 space-y-4",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "batch-url-textarea",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.batchLabel
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
										id: "batch-url-textarea",
										rows: 6,
										dir: "ltr",
										value: batchText,
										onChange: (e) => {
											setBatchText(e.target.value);
											setError(null);
										},
										placeholder: "https://example.com/file-1.pdf\nhttps://example.com/file-2.zip\n/api/sample/guide-pdf",
										className: "w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 font-mono leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
									}),
									batchText.trim() && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-emerald-700 dark:text-emerald-400 font-medium tabular-nums",
												children: t.batchValid(parsedBatch.valid.length)
											}),
											parsedBatch.duplicates > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "text-slate-500 dark:text-slate-400 tabular-nums",
												children: ["· ", t.batchDuplicate(parsedBatch.duplicates)]
											}),
											parsedBatch.invalid.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "text-rose-600 dark:text-rose-400 tabular-nums",
												children: ["· ", t.batchInvalid(parsedBatch.invalid.length)]
											})
										]
									})
								] }),
								error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									role: "alert",
									className: "flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleAlert, {
										className: "w-4 h-4 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: error })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
									className: "flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "checkbox",
										checked: startImmediately,
										onChange: (e) => setStartImmediately(e.target.checked),
										className: "w-4 h-4 rounded accent-teal-700 cursor-pointer"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.autoStartBatchLabel })]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: onClose,
										className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
										children: t.cancel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "submit",
										className: "px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer",
										children: parsedBatch.valid.length > 0 ? t.addBatchCount(parsedBatch.valid.length) : t.addLinks
									})]
								})
							]
						}),
						tab === "torrent" && /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
							onSubmit: handleTorrentSubmit,
							className: "p-6 space-y-4",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "magnet-uri-input",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.magnetLabel
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											id: "magnet-uri-input",
											type: "text",
											dir: "ltr",
											value: magnetInput,
											onChange: (e) => {
												setMagnetInput(e.target.value);
												setError(null);
											},
											placeholder: t.magnetPlaceholder,
											className: "flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: handleInspectMagnet,
											className: "px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shrink-0 cursor-pointer whitespace-nowrap transition-colors",
											children: t.parseMagnetBtn
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "mt-2.5 flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												ref: fileInputRef,
												type: "file",
												accept: ".torrent,application/x-bittorrent",
												onChange: (e) => void handleTorrentFileChange(e),
												className: "sr-only"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												disabled: parsingTorrent,
												onClick: () => fileInputRef.current?.click(),
												className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors disabled:opacity-60",
												children: [parsingTorrent ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
													className: "w-3.5 h-3.5 animate-spin",
													"aria-hidden": "true"
												}) : /* @__PURE__ */ import_jsx_runtime.jsx(FileUp, {
													className: "w-3.5 h-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.uploadTorrentBtn })]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												disabled: parsingTorrent,
												onClick: () => void handleLoadSampleTorrent(),
												className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 text-xs font-medium text-teal-700 dark:text-teal-400 cursor-pointer transition-colors disabled:opacity-60",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, {
													className: "w-3.5 h-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.trySampleTorrentBtn })]
											})
										]
									})
								] }),
								error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									role: "alert",
									className: "flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleAlert, {
										className: "w-4 h-4 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: error })]
								}),
								torrentMeta && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
													dir: "ltr",
													className: "text-xs font-bold text-slate-900 dark:text-slate-100 truncate",
													children: torrentMeta.name
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													className: "text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums",
													children: t.torrentTrackersCount(torrentMeta.trackers.length)
												})]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", { children: [t.torrentInfoHash, ":"] }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													dir: "ltr",
													className: "font-mono text-teal-700 dark:text-teal-400 truncate",
													children: torrentMeta.infoHash
												})]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "px-3.5 py-2 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 text-[11px]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-semibold text-slate-700 dark:text-slate-300",
												children: t.torrentSelectFiles
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-center gap-2",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														onClick: () => handleSetAllTorrentEntries(true),
														className: "text-teal-700 dark:text-teal-400 hover:underline cursor-pointer",
														children: t.torrentSelectAll
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "text-slate-300 dark:text-slate-700",
														children: "|"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("button", {
														type: "button",
														onClick: () => handleSetAllTorrentEntries(false),
														className: "text-slate-500 dark:text-slate-400 hover:underline cursor-pointer",
														children: t.torrentClearAll
													})
												]
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
											className: "max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70",
											children: torrentMeta.files.map((entry, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
												className: "flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-slate-100/70 dark:hover:bg-slate-900/70 cursor-pointer select-none",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "flex items-center gap-2.5 min-w-0",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
														type: "checkbox",
														checked: entry.selected,
														onChange: () => handleToggleTorrentEntry(idx),
														className: "w-3.5 h-3.5 rounded accent-teal-700 shrink-0 cursor-pointer"
													}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
														dir: "ltr",
														className: "text-xs font-mono text-slate-800 dark:text-slate-200 truncate",
														children: entry.path
													})]
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													dir: "ltr",
													className: "text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0",
													children: entry.length > 0 ? formatBytes(entry.length, 1, language) : "—"
												})]
											}) }, `${entry.path}-${idx}`))
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "px-3.5 py-2 bg-slate-100/70 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "tabular-nums",
												children: t.torrentSelectedSummary(torrentSelectedCount, torrentMeta.files.length)
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "font-mono tabular-nums font-semibold",
												children: torrentSelectedBytes > 0 ? formatBytes(torrentSelectedBytes, 1, language) : "—"
											})]
										})
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-2.5",
									children: t.torrentWebNotice
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: onClose,
										className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
										children: t.cancel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "submit",
										disabled: !torrentMeta,
										className: "px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer",
										children: t.torrentAddBtn
									})]
								})
							]
						})
					]
				})
			]
		})]
	});
}
// src/components/DetailsDrawer.tsx
function DetailsDrawer({ item, language, t, onClose, onPause, onResume, onRetry, onSaveFile, onDelete, onChangeQuality, onVerifySha256, onToggleTorrentFile }) {
	const [copied, setCopied] = import_react.useState(false);
	const [copiedHash, setCopiedHash] = import_react.useState(false);
	const [computingHash, setComputingHash] = import_react.useState(false);
	const [hashUnavailable, setHashUnavailable] = import_react.useState(false);
	const [expectedHash, setExpectedHash] = import_react.useState("");
	import_react.useEffect(() => {
		setCopied(false);
		setCopiedHash(false);
		setComputingHash(false);
		setHashUnavailable(false);
		setExpectedHash("");
	}, [item?.id]);
	import_react.useEffect(() => {
		if (!item) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [item, onClose]);
	if (!item) return null;
	const progress = item.status === "completed" ? 100 : calculateProgress(item.downloadedBytes, item.totalBytes);
	const SAMPLE_NOTE_BY_URL_KEY = {
		"mountain-video": "seed-video-mountain",
		"architecture-video": "seed-video-architecture",
		"demo-bundle": "seed-archive-bundle",
		"guide-pdf": "seed-guide-pdf",
		"ambient-wav": "seed-ambient-audio"
	};
	const sampleUrlMatch = item.url.match(/\/api\/sample\/([^/?#]+)/);
	const mappedNoteKey = sampleUrlMatch?.[1] ? SAMPLE_NOTE_BY_URL_KEY[sampleUrlMatch[1]] : void 0;
	const localizedNote = t.sampleNotes[item.id] ?? (mappedNoteKey ? t.sampleNotes[mappedNoteKey] : void 0) ?? item.note;
	const hasMultipleSegments = Boolean(item.segments && item.segments.length > 1);
	const cleanedExpected = expectedHash.trim().toLowerCase();
	const hashComparison = item.sha256 && cleanedExpected.length >= 8 ? item.sha256.toLowerCase() === cleanedExpected ? "verified" : "mismatch" : null;
	const handleCopyUrl = async () => {
		try {
			const absoluteUrl = item.url.startsWith("/") ? `${window.location.origin}${item.url}` : item.url;
			await navigator.clipboard.writeText(absoluteUrl);
			setCopied(true);
			setTimeout(() => setCopied(false), 1800);
		} catch {}
	};
	const handleCopyHash = async () => {
		if (!item.sha256) return;
		try {
			await navigator.clipboard.writeText(item.sha256);
			setCopiedHash(true);
			setTimeout(() => setCopiedHash(false), 1800);
		} catch {}
	};
	const handleComputeHash = async () => {
		if (!onVerifySha256 || computingHash) return;
		setComputingHash(true);
		setHashUnavailable(false);
		try {
			if (!await onVerifySha256(item.id)) setHashUnavailable(true);
		} finally {
			setComputingHash(false);
		}
	};
	const torrentSelectedCount = item.torrentMeta ? item.torrentMeta.files.filter((f) => f.selected).length : 0;
	const torrentSelectedBytes = item.torrentMeta ? sumSelectedTorrentBytes(item.torrentMeta.files) : 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex justify-end",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": t.detailsDrawerAria,
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.closeDetailsBackdrop,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
			className: "relative w-full max-w-md h-full bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						className: "text-sm font-bold text-slate-900 dark:text-slate-100",
						children: t.fileDetailsTitle
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t.closeDetails,
						className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex-1 overflow-y-auto px-6 py-5 space-y-6",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-start gap-3.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: `w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${getCategoryIconBg(item.category)}`,
								children: /* @__PURE__ */ import_jsx_runtime.jsx(FileTypeIcon, {
									category: item.category,
									className: "w-6 h-6"
								})
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
									dir: "ltr",
									className: "text-sm font-bold text-slate-900 dark:text-slate-100 break-all text-start",
									children: item.filename
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
									className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
									children: [
										t.categoryLabels[item.category],
										" · ",
										t.statusLabels[item.status]
									]
								})]
							})]
						}),
						localizedNote && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-lg border border-slate-100 dark:border-slate-800",
							children: localizedNote
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.downloadProgress
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										dir: "ltr",
										className: "font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100",
										children: [progress.toFixed(1), "%"]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: `h-full rounded-full transition-[width] duration-150 ${item.status === "completed" ? "bg-emerald-600" : item.status === "failed" ? "bg-rose-600" : item.status === "paused" ? "bg-amber-500" : "bg-teal-600"}`,
										style: { width: `${progress}%` }
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between text-xs text-slate-500 dark:text-slate-400",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										dir: "ltr",
										className: "font-mono tabular-nums",
										children: `${formatBytes(item.downloadedBytes, 1, language)} / ${formatBytes(item.totalBytes, 1, language)}`
									}), item.status === "downloading" && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										dir: "ltr",
										className: "font-mono tabular-nums",
										children: formatSpeed(item.speedBps)
									})]
								})
							]
						}),
						hasMultipleSegments && item.segments && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-semibold text-slate-700 dark:text-slate-300",
									children: t.segmentsHeading
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums",
									children: t.connectionsUnit(item.segments.length)
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-1.5",
								dir: "ltr",
								children: item.segments.map((seg) => {
									const pct = getSegmentProgress(seg);
									const barColor = seg.status === "done" ? "bg-emerald-500" : seg.status === "error" ? "bg-rose-500" : seg.status === "active" ? "bg-teal-500" : "bg-amber-500/80";
									return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: `#${seg.index + 1}` }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-slate-700 dark:text-slate-200",
												children: `${Math.round(pct)}%`
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden",
											children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
												className: `h-full rounded-full transition-[width] duration-150 ${barColor}`,
												style: { width: `${pct}%` }
											})
										})]
									}, seg.index);
								})
							})]
						}),
						item.torrentMeta && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "font-semibold text-slate-700 dark:text-slate-300",
										children: t.torrentSelectFiles
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-[11px] text-slate-500 dark:text-slate-400 tabular-nums",
										children: t.torrentSelectedSummary(torrentSelectedCount, item.torrentMeta.files.length)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "text-slate-500 dark:text-slate-400 shrink-0",
												children: [t.torrentInfoHash, ":"]
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "font-mono text-teal-700 dark:text-teal-400 truncate",
												children: item.torrentMeta.infoHash
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("ul", {
											className: "max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70",
											children: item.torrentMeta.files.map((entry, idx) => /* @__PURE__ */ import_jsx_runtime.jsx("li", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("label", {
												className: "flex items-center justify-between gap-2.5 px-3 py-2 hover:bg-slate-100/70 dark:hover:bg-slate-900/70 cursor-pointer select-none",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "flex items-center gap-2 min-w-0",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
														type: "checkbox",
														checked: entry.selected,
														disabled: !onToggleTorrentFile,
														onChange: () => onToggleTorrentFile?.(item.id, idx),
														className: "w-3.5 h-3.5 rounded accent-teal-700 shrink-0 cursor-pointer"
													}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
														dir: "ltr",
														className: "text-xs font-mono text-slate-800 dark:text-slate-200 truncate",
														children: entry.path
													})]
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
													dir: "ltr",
													className: "text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0",
													children: entry.length > 0 ? formatBytes(entry.length, 1, language) : "—"
												})]
											}) }, `${entry.path}-${idx}`))
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "px-3 py-2 bg-slate-100/70 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.torrentTrackersCount(item.torrentMeta.trackers.length) }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "font-mono tabular-nums font-semibold",
												children: torrentSelectedBytes > 0 ? formatBytes(torrentSelectedBytes, 1, language) : "—"
											})]
										})
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] leading-relaxed text-slate-500 dark:text-slate-400",
									children: t.torrentWebNotice
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
									children: t.sourceUrl
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => void handleCopyUrl(),
									className: "flex items-center gap-1 text-xs text-teal-700 dark:text-teal-400 hover:underline cursor-pointer",
									children: [copied ? /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: copied ? t.copied : t.copyLink })]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								dir: "ltr",
								className: "p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all",
								children: item.url
							})]
						}),
						item.errorMessage && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "font-semibold block mb-0.5",
								children: t.errorCause
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: item.errorMessage })]
						}),
						item.status === "completed" && !item.torrentMeta && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2.5 pt-1 border-t border-slate-100 dark:border-slate-800",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-2 pt-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
										children: t.sha256Heading
									}), onVerifySha256 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										disabled: computingHash,
										onClick: () => void handleComputeHash(),
										className: "flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors disabled:opacity-60",
										children: [computingHash && /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
											className: "w-3 h-3 animate-spin",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: computingHash ? t.sha256Computing : t.sha256ComputeBtn })]
									})]
								}),
								item.sha256 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "font-mono text-[10px] text-slate-700 dark:text-slate-200 break-all flex-1",
												children: item.sha256
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => void handleCopyHash(),
												"aria-label": t.copyLink,
												className: "p-1 rounded text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 shrink-0 cursor-pointer",
												children: copiedHash ? /* @__PURE__ */ import_jsx_runtime.jsx(Check, { className: "w-3.5 h-3.5 text-emerald-500" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Copy, { className: "w-3.5 h-3.5" })
											})]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											type: "text",
											dir: "ltr",
											value: expectedHash,
											onChange: (e) => setExpectedHash(e.target.value),
											placeholder: t.sha256ExpectedPlaceholder,
											className: "w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
										}),
										hashComparison === "verified" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldCheck, {
												className: "w-4 h-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.sha256Verified })]
										}),
										hashComparison === "mismatch" && /* @__PURE__ */ import_jsx_runtime.jsxs("p", {
											className: "flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(ShieldAlert, {
												className: "w-4 h-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.sha256Mismatch })]
										})
									]
								}),
								hashUnavailable && !item.sha256 && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-amber-700 dark:text-amber-400",
									children: t.sha256Unavailable
								})
							]
						}),
						item.category === "video" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-semibold text-slate-700 dark:text-slate-300",
									children: t.videoQualityHeading
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									dir: "ltr",
									className: "font-mono text-[11px] text-slate-500 dark:text-slate-400",
									children: getVideoQualityMeta(item.videoQuality ?? "1080p").resolution
								})]
							}), onChangeQuality && (item.status === "paused" || item.status === "queued" || item.status === "failed") ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-2 gap-1.5",
								role: "radiogroup",
								"aria-label": t.changeVideoQualityAria,
								children: VIDEO_QUALITY_OPTIONS.map((opt) => {
									const isSelected = (item.videoQuality ?? "1080p") === opt.id;
									const estSize = estimateVideoSizeForQuality(item.baseSizeBytes, opt.id);
									return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										role: "radio",
										"aria-checked": isSelected,
										onClick: () => onChangeQuality(item.id, opt.id),
										className: `px-2.5 py-2 rounded-lg border text-start transition-colors cursor-pointer ${isSelected ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200" : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "block text-xs font-semibold",
											children: t.qualityLabels[opt.id].shortLabel
										}), estSize !== null && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											dir: "ltr",
											className: "block text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400",
											children: formatBytes(estSize, 1, language)
										})]
									}, opt.id);
								})
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-slate-600 dark:text-slate-300",
								children: t.qualityLabels[item.videoQuality ?? "1080p"].label
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("dl", {
							className: "divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-xs",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.mimeType
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										dir: "ltr",
										className: "font-mono text-slate-800 dark:text-slate-200 truncate",
										children: item.mimeType
									})]
								}),
								item.connections && item.connections > 1 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.connectionsLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										className: "text-slate-800 dark:text-slate-200 tabular-nums",
										children: t.connectionsUnit(item.connections)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.resumeSupport
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										className: "text-slate-800 dark:text-slate-200",
										children: item.supportsRange ? t.supported : t.notSupported
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.etaLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										className: "text-slate-800 dark:text-slate-200 tabular-nums",
										children: item.status === "downloading" ? formatEta(item.etaSeconds, language) : "—"
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.addedAt
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										className: "text-slate-800 dark:text-slate-200 tabular-nums",
										children: formatDateLocale(item.createdAt, language)
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "py-2.5 flex items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("dt", {
										className: "text-slate-500 dark:text-slate-400",
										children: t.completedAt
									}), /* @__PURE__ */ import_jsx_runtime.jsx("dd", {
										className: "text-slate-800 dark:text-slate-200 tabular-nums",
										children: formatDateLocale(item.completedAt, language)
									})]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0",
					children: [
						item.status === "downloading" && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onPause(item.id),
							className: "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.pauseDownload })]
						}),
						(item.status === "paused" || item.status === "queued") && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onResume(item.id),
							disabled: Boolean(item.torrentMeta && !item.torrentMeta.webSeedUrl),
							className: "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: item.downloadedBytes > 0 ? t.resumeDownload : t.startDownload })]
						}),
						item.status === "failed" && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onRetry(item.id),
							className: "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.retryDownload })]
						}),
						item.status === "completed" && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							onClick: () => onSaveFile(item),
							className: "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-4 h-4" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.saveFile })]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: () => {
								onDelete(item.id);
								onClose();
							},
							"aria-label": t.deleteAria(item.filename),
							className: "p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:text-rose-400 transition-colors cursor-pointer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-4 h-4" })
						})
					]
				})
			]
		})]
	});
}
// src/components/SettingsModal.tsx
function SettingsModal({ open, settings, completedCount, t, onClose, onSave, onClearCompleted }) {
	const [maxConcurrent, setMaxConcurrent] = import_react.useState(settings.maxConcurrent);
	const [connectionsPerDownload, setConnectionsPerDownload] = import_react.useState(settings.connectionsPerDownload);
	const [speedLimitKBps, setSpeedLimitKBps] = import_react.useState(settings.speedLimitKBps);
	const [autoStartQueue, setAutoStartQueue] = import_react.useState(settings.autoStartQueue);
	const [defaultVideoQuality, setDefaultVideoQuality] = import_react.useState(settings.defaultVideoQuality);
	const [language, setLanguage] = import_react.useState(settings.language);
	const [confirmClear, setConfirmClear] = import_react.useState(false);
	import_react.useEffect(() => {
		if (!open) return;
		setMaxConcurrent(settings.maxConcurrent);
		setConnectionsPerDownload(settings.connectionsPerDownload);
		setSpeedLimitKBps(settings.speedLimitKBps);
		setAutoStartQueue(settings.autoStartQueue);
		setDefaultVideoQuality(settings.defaultVideoQuality);
		setLanguage(settings.language);
		setConfirmClear(false);
	}, [open, settings]);
	import_react.useEffect(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	if (!open) return null;
	const handleSubmit = (e) => {
		e.preventDefault();
		onSave({
			...settings,
			maxConcurrent: Math.max(1, Math.min(6, Number(maxConcurrent) || 3)),
			connectionsPerDownload: Math.max(1, Math.min(32, Number(connectionsPerDownload) || 8)),
			speedLimitKBps: Math.max(0, Number(speedLimitKBps) || 0),
			autoStartQueue,
			defaultVideoQuality,
			language
		});
		onClose();
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "settings-title",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.closeSettingsBackdrop,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800",
				children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
					id: "settings-title",
					className: "text-base font-bold text-slate-900 dark:text-slate-100",
					children: t.settingsTitle
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t.close,
					className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: handleSubmit,
				className: "p-6 space-y-5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
						htmlFor: "app-language-select",
						className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
						children: t.appLanguageLabel
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
						id: "app-language-select",
						value: language,
						onChange: (e) => setLanguage(e.target.value),
						className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "en",
							children: "English (LTR)"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("option", {
							value: "fa",
							children: "فارسی (RTL)"
						})]
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between mb-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "max-concurrent-range",
								className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
								children: t.maxConcurrentLabel
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "tabular-nums text-xs font-bold text-teal-700 dark:text-teal-400",
								children: t.filesUnit(maxConcurrent)
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							id: "max-concurrent-range",
							type: "range",
							dir: "ltr",
							min: 1,
							max: 6,
							step: 1,
							value: maxConcurrent,
							onChange: (e) => setMaxConcurrent(Number(e.target.value)),
							className: "w-full accent-teal-700 cursor-pointer"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1",
							dir: "ltr",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "1" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "2" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "3" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "4" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "5" }),
								/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "6" })
							]
						})
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-between mb-2",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
							children: t.connectionsLabel
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "tabular-nums text-xs font-bold text-teal-700 dark:text-teal-400",
							children: t.connectionsUnit(connectionsPerDownload)
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "grid grid-cols-6 gap-1.5",
						role: "group",
						"aria-label": t.connectionsLabel,
						dir: "ltr",
						children: [
							1,
							2,
							4,
							8,
							16,
							32
						].map((preset) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							"aria-pressed": connectionsPerDownload === preset,
							onClick: () => setConnectionsPerDownload(preset),
							className: `py-1.5 rounded-md text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${connectionsPerDownload === preset ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
							children: preset
						}, preset))
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [
						/* @__PURE__ */ import_jsx_runtime.jsx("label", {
							htmlFor: "speed-limit-input",
							className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
							children: t.speedLimitInputLabel
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							id: "speed-limit-input",
							type: "number",
							min: 0,
							max: 102400,
							step: 64,
							dir: "ltr",
							value: speedLimitKBps,
							onChange: (e) => setSpeedLimitKBps(Math.max(0, Number(e.target.value) || 0)),
							className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("p", {
							className: "mt-1.5 text-[11px] text-slate-500 dark:text-slate-400",
							children: [
								t.speedLimitHintBefore,
								/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "font-mono",
									children: "0"
								}),
								t.speedLimitHintAfter
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "mt-2 flex flex-wrap gap-1.5",
							children: [
								0,
								256,
								512,
								1024,
								2048
							].map((preset) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
								type: "button",
								onClick: () => setSpeedLimitKBps(preset),
								className: `px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${speedLimitKBps === preset ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"}`,
								children: preset === 0 ? t.unlimited : /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									dir: "ltr",
									className: "inline-block font-mono tabular-nums",
									children: `${preset} KB/s`
								})
							}, preset))
						})
					] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
						htmlFor: "default-quality-select",
						className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
						children: t.defaultQualityLabel
					}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
						id: "default-quality-select",
						value: defaultVideoQuality,
						onChange: (e) => setDefaultVideoQuality(e.target.value),
						className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer",
						children: VIDEO_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
							value: opt.id,
							children: [
								t.qualityLabels[opt.id].label,
								" — ",
								opt.resolution
							]
						}, opt.id))
					})] }),
					/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
						className: "flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "checkbox",
							checked: autoStartQueue,
							onChange: (e) => setAutoStartQueue(e.target.checked),
							className: "w-4 h-4 rounded accent-teal-700 cursor-pointer"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.autoStartQueueLabel })]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsx("div", {
						className: "pt-4 border-t border-slate-100 dark:border-slate-800",
						children: !confirmClear ? /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
							type: "button",
							disabled: completedCount === 0,
							onClick: () => setConfirmClear(true),
							className: "w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, {
								className: "w-3.5 h-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.clearCompletedBtn(completedCount) })]
						}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "text-xs text-rose-700 dark:text-rose-300",
								children: t.areYouSure
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setConfirmClear(false),
									className: "px-2.5 py-1 rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer",
									children: t.cancel
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => {
										onClearCompleted();
										setConfirmClear(false);
									},
									className: "px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer",
									children: t.confirmClear
								})]
							})]
						})
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: onClose,
							className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
							children: t.cancel
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							className: "px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer",
							children: t.saveSettings
						})]
					})
				]
			})]
		})]
	});
}
// src/components/SchedulerModal.tsx
var DAY_INDICES = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
];
function SchedulerModal({ open, schedule, t, onClose, onSave }) {
	const [draft, setDraft] = import_react.useState(schedule);
	import_react.useEffect(() => {
		if (!open) return;
		setDraft(schedule);
	}, [open, schedule]);
	import_react.useEffect(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	if (!open) return null;
	const toggleDay = (day) => {
		setDraft((prev) => {
			const nextDays = prev.days.includes(day) ? prev.days.filter((d) => d !== day) : [...prev.days, day].sort((a, b) => a - b);
			return {
				...prev,
				days: nextDays.length > 0 ? nextDays : [day]
			};
		});
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		onSave(draft);
		onClose();
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "scheduler-title",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.close,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden",
			children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ import_jsx_runtime.jsx(CalendarClock, {
						className: "w-4.5 h-4.5 text-teal-600 dark:text-teal-400",
						"aria-hidden": "true"
					}), /* @__PURE__ */ import_jsx_runtime.jsx("h2", {
						id: "scheduler-title",
						className: "text-base font-bold text-slate-900 dark:text-slate-100",
						children: t.schedulerTitle
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t.close,
					className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer",
					children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
				})]
			}), /* @__PURE__ */ import_jsx_runtime.jsxs("form", {
				onSubmit: handleSubmit,
				className: "p-6 space-y-5",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
						className: "flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "block text-xs font-semibold text-slate-900 dark:text-slate-100",
							children: t.schedulerEnable
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
							className: "block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5",
							children: t.schedulerEnableHint
						})] }), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
							type: "checkbox",
							checked: draft.enabled,
							onChange: (e) => setDraft((prev) => ({
								...prev,
								enabled: e.target.checked
							})),
							className: "w-4 h-4 rounded accent-teal-600 cursor-pointer shrink-0"
						})]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: `space-y-4 transition-opacity ${draft.enabled ? "opacity-100" : "opacity-50"}`,
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
								htmlFor: "scheduler-start-time",
								className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
								children: t.schedulerStartTime
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								id: "scheduler-start-time",
								type: "time",
								dir: "ltr",
								value: draft.startTime,
								onChange: (e) => setDraft((prev) => ({
									...prev,
									startTime: e.target.value || "02:00"
								})),
								className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
							})] }),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
									className: "flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "checkbox",
										checked: draft.stopEnabled,
										onChange: (e) => setDraft((prev) => ({
											...prev,
											stopEnabled: e.target.checked
										})),
										className: "w-4 h-4 rounded accent-teal-600 cursor-pointer"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.schedulerStopEnable })]
								}), draft.stopEnabled && /* @__PURE__ */ import_jsx_runtime.jsx("input", {
									id: "scheduler-stop-time",
									type: "time",
									dir: "ltr",
									"aria-label": t.schedulerStopTime,
									value: draft.stopTime,
									onChange: (e) => setDraft((prev) => ({
										...prev,
										stopTime: e.target.value || "07:00"
									})),
									className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2",
								children: t.schedulerDaysLabel
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-7 gap-1.5",
								children: DAY_INDICES.map((dayIdx) => {
									const selected = draft.days.includes(dayIdx);
									return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										"aria-pressed": selected,
										onClick: () => toggleDay(dayIdx),
										className: `py-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${selected ? "bg-teal-700 border-teal-700 text-white dark:bg-teal-600 dark:border-teal-600" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
										children: t.weekdayShort[dayIdx]
									}, dayIdx);
								})
							})] })
						]
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: onClose,
							className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
							children: t.cancel
						}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "submit",
							className: "px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer",
							children: t.saveSchedule
						})]
					})
				]
			})]
		})]
	});
}
// src/utils/browserPages.ts
var BROWSER_HOME_URL = "fluxget://home";
var BROWSER_MEDIA_URL = "fluxget://media";
var BROWSER_LIBRARY_URL = "fluxget://library";
var DEFAULT_BOOKMARKS = [
	{
		id: "bm-home",
		title: "Start",
		url: BROWSER_HOME_URL
	},
	{
		id: "bm-media",
		title: "Media Hub",
		url: BROWSER_MEDIA_URL
	},
	{
		id: "bm-library",
		title: "Resource Library",
		url: BROWSER_LIBRARY_URL
	}
];
var BUILTIN_MEDIA_RESOURCES = [
	{
		id: "hub-mountain-video",
		url: "/api/sample/mountain-video?quality=1080p",
		filename: "mountain-timelapse-1080p.mp4",
		category: "video",
		mimeHint: "video/mp4",
		sizeBytes: 5242880,
		baseSizeBytes: 5242880,
		isSample: true,
		sourceTag: "video",
		titleEn: "Mountain Dawn Timelapse",
		titleFa: "تایم‌لپس طلوع کوهستان",
		descEn: "Ultra-smooth outdoor sample clip available in 360p up to 4K or MP3 audio with Persian subtitles.",
		descFa: "کلیپ نمونه طبیعت با امکان انتخاب کیفیت از 360p تا 4K و زیرنویس فارسی هماهنگ.",
		subtitleUrl: "/api/subtitle/mountain-video?lang=fa",
		subtitleLang: "fa",
		subtitleLabel: "فارسی"
	},
	{
		id: "hub-architecture-video",
		url: "/api/sample/architecture-video?quality=720p",
		filename: "persian-architecture-720p.mp4",
		category: "video",
		mimeHint: "video/mp4",
		sizeBytes: Math.round(2080374.784),
		baseSizeBytes: Math.round(3355443.2),
		isSample: true,
		sourceTag: "video",
		titleEn: "Geometric Tilework Documentary",
		titleFa: "مستند کوتاه معماری ایرانی",
		descEn: "Short architectural study with instant quality switching and Persian subtitles (.srt / .vtt).",
		descFa: "مستند کوتاه معماری با امکان تغییر کیفیت و دانلود همراه با زیرنویس فارسی (.srt / .vtt).",
		subtitleUrl: "/api/subtitle/architecture-video?lang=fa",
		subtitleLang: "fa",
		subtitleLabel: "فارسی"
	},
	{
		id: "hub-ambient-wav",
		url: "/api/sample/ambient-wav",
		filename: "calm-chord-loop.wav",
		category: "audio",
		mimeHint: "audio/wav",
		sizeBytes: 352844,
		isSample: true,
		sourceTag: "audio",
		titleEn: "Calm Chord Ambient Loop",
		titleFa: "لوپ صوتی آرام‌بخش WAV",
		descEn: "Uncompressed stereo PCM audio sample ready for direct download.",
		descFa: "فایل صوتی نمونه با فرمت استاندارد WAV و آماده دانلود مستقیم."
	}
];
var BUILTIN_LIBRARY_RESOURCES = [
	{
		id: "lib-bundle-zip",
		url: "/api/sample/demo-bundle",
		filename: "fluxget-assets-bundle.zip",
		category: "archive",
		mimeHint: "application/zip",
		sizeBytes: 4194304,
		isSample: true,
		sourceTag: "link",
		titleEn: "Sample Assets Bundle (ZIP)",
		titleFa: "بسته نمونه فشرده (۴ مگابایت)",
		descEn: "Real 4 MB ZIP archive for testing pause, resume, and speed throttling.",
		descFa: "آرشیو واقعی ۴ مگابایتی ZIP برای آزمایش توقف، ادامه و کنترل سرعت."
	},
	{
		id: "lib-guide-pdf",
		url: "/api/sample/guide-pdf",
		filename: "fluxget-user-guide.pdf",
		category: "document",
		mimeHint: "application/pdf",
		sizeBytes: 877,
		isSample: true,
		sourceTag: "link",
		titleEn: "FluxGet Quick User Guide",
		titleFa: "دفترچه راهنمای سریع فلاکس‌گت",
		descEn: "Compact PDF reference sheet for download manager shortcuts and queues.",
		descFa: "راهنمای فشرده PDF درباره صف دانلود، محدودیت سرعت و انتخاب کیفیت."
	},
	{
		id: "lib-diagram-svg",
		url: "/api/sample/diagram-svg",
		filename: "download-flow-diagram.svg",
		category: "image",
		mimeHint: "image/svg+xml",
		sizeBytes: 1200,
		isSample: true,
		sourceTag: "image",
		titleEn: "Transfer Flow Vector Diagram",
		titleFa: "دیاگرام برداری جریان دانلود",
		descEn: "Crisp SVG illustration showing ranged streaming and resume flow.",
		descFa: "تصویر برداری SVG برای نمایش نحوه دریافت و ادامه دانلود."
	}
];
function isBuiltinBrowserUrl(url) {
	return url === "fluxget://home" || url === "fluxget://media" || url === "fluxget://library";
}
function normalizeBrowserAddress(rawInput) {
	const trimmed = rawInput.trim();
	if (!trimmed) return { ok: false };
	const lower = trimmed.toLowerCase();
	if (lower === "fluxget://home" || lower === "bargir://home") return {
		ok: true,
		url: BROWSER_HOME_URL
	};
	if (lower === "fluxget://media" || lower === "bargir://media") return {
		ok: true,
		url: BROWSER_MEDIA_URL
	};
	if (lower === "fluxget://library" || lower === "bargir://library") return {
		ok: true,
		url: BROWSER_LIBRARY_URL
	};
	let candidate = trimmed;
	if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
		if (candidate.includes(" ") || !candidate.includes(".")) return { ok: false };
		candidate = `https://${candidate}`;
	}
	try {
		const parsed = new URL(candidate);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return { ok: false };
		if (parsed.username || parsed.password) return { ok: false };
		return {
			ok: true,
			url: parsed.toString()
		};
	} catch {
		return { ok: false };
	}
}
function getBuiltinResourcesForUrl(url) {
	if (url === "fluxget://media") return BUILTIN_MEDIA_RESOURCES;
	if (url === "fluxget://library") return BUILTIN_LIBRARY_RESOURCES;
	if (url === "fluxget://home") return [BUILTIN_MEDIA_RESOURCES[0], BUILTIN_LIBRARY_RESOURCES[0]];
	return [];
}
// src/utils/autoTranslate.ts
function isPersianLangOrUrl(lang, url) {
	if (lang && /^(fa|per|fas|farsi|persian)$/i.test(lang.trim())) return true;
	if (!url) return false;
	if (url.startsWith("/api/subtitle/")) return true;
	return /[._-](fa|per|fas|farsi|persian)(?:[._-]|$)/i.test(url);
}
/**
* Chooses the fastest, most accurate path for attaching Persian subtitles to any video:
* 1) Already-Persian subtitle track -> reuse directly
* 2) Non-Persian subtitle track -> translate exact timestamps via /api/translate/subtitles
* 3) Direct external http/https video (up to 4 GB) -> run ffmpeg chunked job via /api/translate/jobs/url
*/
function resolveAutoTranslateRequest(input) {
	const style = input.style ?? "faithful";
	const cleanSub = input.subtitleUrl?.trim() || "";
	const cleanMedia = input.mediaUrl.trim();
	if (cleanSub && isPersianLangOrUrl(input.subtitleLang, cleanSub)) return {
		action: "use_existing_fa",
		subtitleUrl: cleanSub
	};
	if (cleanSub && /^https?:\/\//i.test(cleanSub)) return {
		action: "translate_subtitle",
		endpoint: "/api/translate/subtitles",
		body: {
			subtitleUrl: cleanSub,
			filename: input.filename,
			style
		}
	};
	if (!input.isSample && /^https?:\/\//i.test(cleanMedia)) return {
		action: "translate_media",
		endpoint: "/api/translate/jobs/url",
		body: {
			mediaUrl: cleanMedia,
			filename: input.filename,
			style
		}
	};
	return { action: "none" };
}
function getTranslatedDownloadUrl(result, format) {
	const isVtt = format === "vtt";
	return {
		url: isVtt ? result.vttUrl : result.srtUrl,
		filename: isVtt ? result.vttFilename : result.srtFilename,
		mimeType: isVtt ? "text/vtt" : "application/x-subrip"
	};
}
function sleepAbortable(ms, signal) {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(new DOMException("Cancelled", "AbortError"));
			return;
		}
		const timer = window.setTimeout(() => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		}, ms);
		const onAbort = () => {
			window.clearTimeout(timer);
			reject(new DOMException("Cancelled", "AbortError"));
		};
		signal?.addEventListener("abort", onAbort, { once: true });
	});
}
async function pollTranslationJob(jobId, options) {
	const intervalMs = options?.intervalMs ?? 1200;
	try {
		while (true) {
			if (options?.signal?.aborted) return {
				ok: false,
				error: "Cancelled"
			};
			const res = await fetch(`/api/translate/jobs/${encodeURIComponent(jobId)}`, { signal: options?.signal });
			const json = await res.json();
			if (!res.ok || !json.ok || !json.job) return {
				ok: false,
				error: json.error || "Unable to check translation job status."
			};
			const job = json.job;
			options?.onProgress?.(job);
			if (job.phase === "completed" && job.result) return {
				ok: true,
				data: job.result
			};
			if (job.phase === "failed") return {
				ok: false,
				error: job.error || "Translation job failed."
			};
			if (job.phase === "cancelled") return {
				ok: false,
				error: "Cancelled"
			};
			await sleepAbortable(intervalMs, options?.signal);
		}
	} catch (err) {
		if (err instanceof Error && err.name === "AbortError") {
			fetch(`/api/translate/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" }).catch(() => {});
			return {
				ok: false,
				error: "Cancelled"
			};
		}
		return {
			ok: false,
			error: "Network error while polling translation job."
		};
	}
}
async function executeAutoTranslate(plan, signal, onProgress) {
	try {
		if (plan.action === "translate_media") {
			const res = await fetch(plan.endpoint, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(plan.body),
				signal
			});
			const json = await res.json();
			if (!res.ok || !json.ok || !json.job) return {
				ok: false,
				error: json.error || "Failed to start full-video translation."
			};
			onProgress?.(json.job);
			return pollTranslationJob(json.job.jobId, {
				signal,
				onProgress
			});
		}
		const res = await fetch(plan.endpoint, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(plan.body),
			signal
		});
		const data = await res.json();
		if (!res.ok || !data.ok || !data.id) return {
			ok: false,
			error: data.error || "Auto-translation failed."
		};
		return {
			ok: true,
			data: {
				id: data.id,
				sourceLanguage: data.sourceLanguage || "Unknown",
				cues: Array.isArray(data.cues) ? data.cues : [],
				srtFilename: data.srtFilename || "video.fa.srt",
				vttFilename: data.vttFilename || "video.fa.vtt",
				srtUrl: data.srtUrl || `/api/subtitle/translated/${data.id}?format=srt`,
				vttUrl: data.vttUrl || `/api/subtitle/translated/${data.id}?format=vtt`
			}
		};
	} catch (err) {
		if (err instanceof Error && err.name === "AbortError") return {
			ok: false,
			error: "Cancelled"
		};
		return {
			ok: false,
			error: "Network error during auto-translation."
		};
	}
}
// src/components/VideoPlayerModal.tsx
var SAMPLE_DURATION_SEC = 20;
function extractSampleId(url) {
	return url.match(/\/api\/sample\/([^/?#]+)/i)?.[1] ?? null;
}
function VideoPlayerModal({ resource, quality, includePersianSub, subtitleFormat, language, t, overrideCues, onClose, onChangeQuality, onTogglePersianSub, onChangeSubtitleFormat, onDownloadVideo, onDownloadSubtitleOnly, onOpenTranslator }) {
	const [playing, setPlaying] = import_react.useState(true);
	const [currentTime, setCurrentTime] = import_react.useState(0);
	const [showCc, setShowCc] = import_react.useState(true);
	const [cues, setCues] = import_react.useState([]);
	const [loadingSubs, setLoadingSubs] = import_react.useState(false);
	const [autoTranslating, setAutoTranslating] = import_react.useState(false);
	const [autoJob, setAutoJob] = import_react.useState(null);
	const [autoResult, setAutoResult] = import_react.useState(null);
	const [autoError, setAutoError] = import_react.useState(null);
	const sampleId = import_react.useMemo(() => resource ? extractSampleId(resource.url) : null, [resource]);
	const isExternalAutoEligible = Boolean(resource && !resource.isSample && /^https?:\/\//i.test(resource.url));
	const hasSubtitleTrack = Boolean(resource?.subtitleUrl || sampleId || autoResult || isExternalAutoEligible);
	import_react.useEffect(() => {
		if (!resource) return;
		setPlaying(true);
		setCurrentTime(0);
		setShowCc(true);
		setAutoResult(null);
		setAutoJob(null);
		setAutoError(null);
		setAutoTranslating(false);
	}, [resource?.id]);
	import_react.useEffect(() => {
		if (!resource || !includePersianSub || resource.isSample) return;
		if (overrideCues && overrideCues.length > 0) return;
		const plan = resolveAutoTranslateRequest({
			mediaUrl: resource.url,
			subtitleUrl: resource.subtitleUrl,
			subtitleLang: resource.subtitleLang,
			filename: resource.filename,
			isSample: resource.isSample,
			style: "faithful"
		});
		if (plan.action === "use_existing_fa" || plan.action === "none") return;
		const controller = new AbortController();
		setAutoTranslating(true);
		setAutoJob(null);
		setAutoError(null);
		executeAutoTranslate(plan, controller.signal, (job) => {
			if (!controller.signal.aborted) setAutoJob(job);
		}).then((outcome) => {
			if (controller.signal.aborted) return;
			setAutoTranslating(false);
			setAutoJob(null);
			if (outcome.ok) setAutoResult(outcome.data);
			else if (outcome.error !== "Cancelled") setAutoError(outcome.error);
		});
		return () => {
			controller.abort();
		};
	}, [
		resource?.id,
		resource?.url,
		resource?.subtitleUrl,
		resource?.subtitleLang,
		includePersianSub,
		overrideCues
	]);
	import_react.useEffect(() => {
		if (!resource || !sampleId) {
			setCues([]);
			return;
		}
		let active = true;
		setLoadingSubs(true);
		fetch(buildSampleSubtitleUrl(sampleId, "vtt")).then((res) => res.ok ? res.text() : "").then((text) => {
			if (active && text) setCues(parseWebVttCues(text));
		}).catch(() => {
			if (active) setCues([]);
		}).finally(() => {
			if (active) setLoadingSubs(false);
		});
		return () => {
			active = false;
		};
	}, [resource, sampleId]);
	import_react.useEffect(() => {
		if (!resource || !resource.isSample || !playing) return;
		const timer = window.setInterval(() => {
			setCurrentTime((prev) => {
				const next = prev + .1;
				return next >= SAMPLE_DURATION_SEC ? 0 : next;
			});
		}, 100);
		return () => window.clearInterval(timer);
	}, [resource, playing]);
	import_react.useEffect(() => {
		if (!resource) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [resource, onClose]);
	if (!resource) return null;
	const effectiveCues = overrideCues && overrideCues.length > 0 ? overrideCues : cues;
	const activeCue = showCc ? getActiveSubtitleCue(effectiveCues, currentTime) : null;
	const displayTitle = language === "fa" ? resource.titleFa ?? resource.filename : resource.titleEn ?? resource.filename;
	const displaySize = resource.baseSizeBytes ? estimateVideoSizeForQuality(resource.baseSizeBytes, quality) : resource.sizeBytes;
	const isMountain = sampleId === "mountain-video";
	const progressPct = currentTime / SAMPLE_DURATION_SEC * 100;
	const autoProgressLabel = import_react.useMemo(() => {
		if (!autoJob) return t.autoTranslatingPlayerBadge;
		switch (autoJob.phase) {
			case "downloading": return `${t.jobPhaseDownloading} ${autoJob.percent}%`;
			case "probing": return t.jobPhaseProbing;
			case "extracting_subtitles": return t.jobPhaseExtractingSubtitles;
			case "extracting_audio": return `${t.jobPhaseExtractingAudio} ${autoJob.percent}%`;
			case "translating": return `${t.jobPhaseTranslating(autoJob.completedUnits, autoJob.totalUnits)} ${autoJob.percent}%`;
			default: return t.autoTranslatingPlayerBadge;
		}
	}, [autoJob, t]);
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "video-player-title",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.close,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-3xl rounded-xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
							id: "video-player-title",
							className: "text-sm font-bold text-slate-100 truncate",
							children: displayTitle
						}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							dir: "ltr",
							className: "text-[11px] font-mono text-slate-400 truncate mt-0.5 text-start",
							children: resource.filename
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t.close,
						className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "relative aspect-video w-full bg-slate-950 overflow-hidden select-none",
					children: resource.isSample ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
						isMountain ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "absolute inset-0 transition-all duration-1000",
							style: { background: "linear-gradient(180deg, #0b192c 0%, #163a5f 38%, #c06c59 76%, #e7a977 100%)" },
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "absolute left-1/2 -translate-x-1/2 w-36 h-36 rounded-full blur-2xl opacity-70",
								style: {
									background: "#fde68a",
									bottom: `${18 + progressPct * .28}%`
								}
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
								viewBox: "0 0 800 320",
								preserveAspectRatio: "xMidYMax slice",
								className: "absolute inset-x-0 bottom-0 w-full h-[70%]",
								"aria-hidden": "true",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("path", {
									d: "M0 320 L0 190 L130 120 L250 185 L400 75 L540 175 L690 105 L800 180 L800 320 Z",
									fill: "#10253f"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("path", {
									d: "M0 320 L0 235 L160 170 L320 225 L480 140 L630 215 L800 165 L800 320 Z",
									fill: "#081322"
								})]
							})]
						}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "absolute inset-0",
							style: { background: "radial-gradient(circle at 50% 35%, #115e59 0%, #0f172a 68%, #020617 100%)" },
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("svg", {
								viewBox: "0 0 800 450",
								className: "absolute inset-0 w-full h-full opacity-35",
								"aria-hidden": "true",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("defs", { children: /* @__PURE__ */ import_jsx_runtime.jsxs("pattern", {
									id: "persian-tile-grid",
									width: "80",
									height: "80",
									patternUnits: "userSpaceOnUse",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("path", {
										d: "M40 0 L80 40 L40 80 L0 40 Z M40 14 L66 40 L40 66 L14 40 Z",
										fill: "none",
										stroke: "#2dd4bf",
										strokeWidth: "1.2"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("circle", {
										cx: "40",
										cy: "40",
										r: "6",
										fill: "none",
										stroke: "#f59e0b",
										strokeWidth: "1"
									})]
								}) }), /* @__PURE__ */ import_jsx_runtime.jsx("rect", {
									width: "800",
									height: "450",
									fill: "url(#persian-tile-grid)"
								})]
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "absolute inset-x-3 top-3 flex items-start justify-between gap-2 pointer-events-none",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "px-2.5 py-1 rounded-md bg-slate-950/70 border border-slate-700/60 text-[11px] text-slate-200 leading-snug",
								children: t.playerDemoBadge
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								dir: "ltr",
								className: "px-2 py-1 rounded-md bg-slate-950/70 border border-slate-700/60 text-[11px] font-mono text-teal-300 shrink-0 leading-snug",
								children: quality.toUpperCase()
							})]
						}),
						showCc && activeCue && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "absolute inset-x-6 bottom-16 flex justify-center pointer-events-none",
							children: /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								dir: "rtl",
								className: "max-w-xl text-center px-4 py-2 rounded-lg bg-slate-950/82 text-white text-sm sm:text-base font-medium leading-relaxed shadow-lg border border-white/10",
								style: { fontFamily: "\"Vazirmatn\", system-ui, sans-serif" },
								children: activeCue.text
							})
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent px-4 pt-6 pb-3 space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "range",
								dir: "ltr",
								min: 0,
								max: SAMPLE_DURATION_SEC,
								step: .1,
								value: currentTime,
								onChange: (e) => setCurrentTime(Number(e.target.value)),
								"aria-label": "Timeline",
								className: "w-full h-1.5 accent-teal-500 cursor-pointer"
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setPlaying((p) => !p),
											"aria-label": playing ? t.playerPause : t.playerPlay,
											className: "p-1.5 rounded-md text-white hover:bg-white/15 transition-colors cursor-pointer",
											children: playing ? /* @__PURE__ */ import_jsx_runtime.jsx(Pause, { className: "w-4 h-4" }) : /* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4" })
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setCurrentTime(0),
											"aria-label": "Restart",
											className: "p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/15 transition-colors cursor-pointer",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											dir: "ltr",
											className: "text-[11px] font-mono tabular-nums text-slate-200",
											children: `${formatPlaybackTime(currentTime)} / ${formatPlaybackTime(SAMPLE_DURATION_SEC)}`
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									onClick: () => setShowCc((c) => !c),
									disabled: loadingSubs,
									"aria-pressed": showCc,
									className: `flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${showCc ? "bg-teal-600/90 border-teal-400 text-white" : "bg-slate-800/80 border-slate-600 text-slate-300 hover:text-white"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Captions, {
										className: "w-3.5 h-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: showCc ? t.playerCcOn : t.playerCcOff })]
								})]
							})]
						})
					] }) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "relative w-full h-full bg-black",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx("video", {
								controls: true,
								playsInline: true,
								className: "w-full h-full bg-black",
								src: resource.url,
								children: (autoResult?.vttUrl || resource.subtitleUrl) && /* @__PURE__ */ import_jsx_runtime.jsx("track", {
									kind: "subtitles",
									src: autoResult?.vttUrl || resource.subtitleUrl,
									srcLang: autoResult ? "fa" : resource.subtitleLang || "fa",
									label: autoResult ? "فارسی" : resource.subtitleLabel || "فارسی",
									default: true
								}, autoResult?.vttUrl || resource.subtitleUrl)
							}),
							autoTranslating && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "absolute top-3 start-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/80 border border-teal-500/50 text-[11px] text-teal-200 tabular-nums pointer-events-none",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
									className: "w-3 h-3 animate-spin shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: autoProgressLabel })]
							}),
							!autoTranslating && autoResult && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "absolute top-3 start-3 px-2.5 py-1 rounded-md bg-teal-950/85 border border-teal-500/60 text-[11px] text-teal-200 pointer-events-none",
								children: t.autoTranslateReadyBadge(autoResult.sourceLanguage)
							})
						]
					})
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "px-5 py-4 bg-slate-900 border-t border-slate-800 space-y-3",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
								className: "flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
									type: "checkbox",
									checked: includePersianSub && hasSubtitleTrack,
									disabled: !hasSubtitleTrack,
									onChange: (e) => onTogglePersianSub(e.target.checked),
									className: "w-4 h-4 rounded accent-teal-600 cursor-pointer disabled:opacity-40"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: !hasSubtitleTrack ? "text-slate-500" : "",
									children: hasSubtitleTrack ? t.includePersianSubLabel : t.playerNoExternalSub
								})]
							}), hasSubtitleTrack && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1.5",
								dir: "ltr",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
									className: "text-[11px] text-slate-400 me-1",
									children: [t.subtitleFormatLabel, ":"]
								}), ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									"aria-pressed": subtitleFormat === fmt,
									onClick: () => onChangeSubtitleFormat(fmt),
									className: `px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${subtitleFormat === fmt ? "border-teal-500 bg-teal-950/70 text-teal-300" : "border-slate-700 text-slate-400 hover:text-slate-200"}`,
									children: `.${fmt}`
								}, fmt))]
							})]
						}),
						autoError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[11px] text-amber-300/90 leading-relaxed",
							children: t.autoTranslateFailedToast(autoError)
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("select", {
									value: quality,
									dir: "ltr",
									"aria-label": t.selectQualityAria(resource.filename),
									onChange: (e) => onChangeQuality(e.target.value),
									className: "px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-xs font-medium text-teal-300 cursor-pointer",
									children: VIDEO_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
										value: opt.id,
										children: t.qualityLabels[opt.id].selectLabel
									}, opt.id))
								}), displaySize ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
									dir: "ltr",
									className: "text-xs font-mono tabular-nums text-slate-400",
									children: formatBytes(displaySize, 1, language)
								}) : null]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									onOpenTranslator && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => onOpenTranslator(resource),
										className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:border-teal-500 text-xs font-semibold text-teal-300 cursor-pointer whitespace-nowrap transition-colors",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Languages, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorBtnShort })]
									}),
									hasSubtitleTrack && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										disabled: autoTranslating,
										onClick: () => onDownloadSubtitleOnly(autoResult ? {
											...resource,
											subtitleUrl: subtitleFormat === "vtt" ? autoResult.vttUrl : autoResult.srtUrl,
											subtitleLang: "fa",
											subtitleLabel: "فارسی"
										} : resource, subtitleFormat),
										className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Captions, {
											className: "w-3.5 h-3.5 text-teal-400",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: `${t.subtitleDownloadOnly} (.${subtitleFormat})` })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => {
											onDownloadVideo(autoResult ? {
												...resource,
												subtitleUrl: subtitleFormat === "vtt" ? autoResult.vttUrl : autoResult.srtUrl,
												subtitleLang: "fa",
												subtitleLabel: "فارسی"
											} : resource, includePersianSub && hasSubtitleTrack, subtitleFormat);
											onClose();
										},
										className: "flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: includePersianSub && hasSubtitleTrack ? `${t.playerDownloadBtn} + FA` : t.playerDownloadBtn })]
									})
								]
							})]
						})
					]
				})
			]
		})]
	});
}
// src/components/BrowserView.tsx
var BOOKMARKS_STORAGE_KEY = "bargir_browser_bookmarks_v1";
function loadSavedBookmarks() {
	try {
		const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((b) => b && typeof b.id === "string" && typeof b.title === "string" && typeof b.url === "string");
	} catch {
		return [];
	}
}
function BrowserView({ language, direction, defaultVideoQuality, t, playerOverrideCues, playerOverrideVttUrl, onOpenTranslator, onQueueResource, onNotify }) {
	const [history, setHistory] = import_react.useState([BROWSER_HOME_URL]);
	const [historyIdx, setHistoryIdx] = import_react.useState(0);
	const currentUrl = history[historyIdx] ?? "fluxget://home";
	const [addressInput, setAddressInput] = import_react.useState(BROWSER_HOME_URL);
	const [addressError, setAddressError] = import_react.useState(null);
	const [iframeKey, setIframeKey] = import_react.useState(0);
	const [customBookmarks, setCustomBookmarks] = import_react.useState(() => loadSavedBookmarks());
	const [sniffedItems, setSniffedItems] = import_react.useState(() => getBuiltinResourcesForUrl(BROWSER_HOME_URL));
	const [scanning, setScanning] = import_react.useState(false);
	const [scanError, setScanError] = import_react.useState(null);
	const [grabberOpen, setGrabberOpen] = import_react.useState(false);
	const [selectedQualities, setSelectedQualities] = import_react.useState({});
	const [includePersianSub, setIncludePersianSub] = import_react.useState(true);
	const [subtitleFormat, setSubtitleFormat] = import_react.useState("srt");
	const [playingResource, setPlayingResource] = import_react.useState(null);
	import_react.useEffect(() => {
		try {
			localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(customBookmarks));
		} catch {}
	}, [customBookmarks]);
	const builtin = isBuiltinBrowserUrl(currentUrl);
	const getBookmarkDisplayTitle = import_react.useCallback((bm) => {
		if (bm.url === "fluxget://home") return t.browserBookmarkHome;
		if (bm.url === "fluxget://media") return t.browserBookmarkMedia;
		if (bm.url === "fluxget://library") return t.browserBookmarkLibrary;
		return bm.title;
	}, [t]);
	const scanExternalPage = import_react.useCallback(async (targetUrl) => {
		setScanning(true);
		setScanError(null);
		try {
			const res = await fetch("/api/sniff", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ url: targetUrl })
			});
			const data = await res.json();
			if (!res.ok || !data.ok) {
				setSniffedItems([]);
				setScanError(data.error || t.browserScanFailed);
				return;
			}
			const rawItems = data.items || [];
			const detectedAnySub = rawItems.find((entry) => entry.sourceTag === "subtitle" && (entry.subtitleLang === "fa" || /fa|per|fas|farsi|persian/i.test(entry.filename))) ?? rawItems.find((entry) => entry.sourceTag === "subtitle");
			const list = rawItems.map((entry, idx) => ({
				id: `sniff-${idx}-${entry.filename}`,
				url: entry.url,
				filename: entry.filename,
				category: entry.category,
				mimeHint: entry.mimeHint,
				sourceTag: entry.sourceTag,
				isSample: false,
				subtitleLang: entry.subtitleLang ?? (entry.category === "video" && detectedAnySub ? detectedAnySub.subtitleLang : void 0),
				subtitleLabel: entry.subtitleLabel ?? (entry.category === "video" && detectedAnySub ? detectedAnySub.subtitleLabel : void 0),
				subtitleUrl: entry.category === "video" && detectedAnySub ? detectedAnySub.url : void 0
			}));
			setSniffedItems(list);
			if (list.length > 0) setGrabberOpen(true);
			onNotify(t.browserScanResult(list.length), list.length > 0 ? "success" : "info");
		} catch {
			setSniffedItems([]);
			setScanError(t.browserScanFailed);
		} finally {
			setScanning(false);
		}
	}, [onNotify, t]);
	const navigateTo = import_react.useCallback((rawTarget, pushHistory = true) => {
		const normalized = normalizeBrowserAddress(rawTarget);
		if (!normalized.ok) {
			setAddressError(t.browserInvalidAddress);
			return;
		}
		setAddressError(null);
		setScanError(null);
		const nextUrl = normalized.url;
		setAddressInput(nextUrl);
		if (pushHistory) {
			setHistory((prev) => {
				const sliced = prev.slice(0, historyIdx + 1);
				if (sliced[sliced.length - 1] === nextUrl) return sliced;
				return [...sliced, nextUrl];
			});
			setHistoryIdx((prev) => history[prev] === nextUrl ? prev : prev + 1);
		}
		if (isBuiltinBrowserUrl(nextUrl)) {
			const resources = getBuiltinResourcesForUrl(nextUrl);
			setSniffedItems(resources);
			if (nextUrl === "fluxget://media" || nextUrl === "fluxget://library") setGrabberOpen(true);
		} else {
			setSniffedItems([]);
			setIframeKey((k) => k + 1);
			scanExternalPage(nextUrl);
		}
	}, [
		history,
		historyIdx,
		scanExternalPage,
		t.browserInvalidAddress
	]);
	const handleBack = () => {
		if (historyIdx <= 0) return;
		const nextIdx = historyIdx - 1;
		const nextUrl = history[nextIdx];
		setHistoryIdx(nextIdx);
		setAddressInput(nextUrl);
		setAddressError(null);
		setScanError(null);
		if (isBuiltinBrowserUrl(nextUrl)) setSniffedItems(getBuiltinResourcesForUrl(nextUrl));
		else setSniffedItems([]);
	};
	const handleForward = () => {
		if (historyIdx >= history.length - 1) return;
		const nextIdx = historyIdx + 1;
		const nextUrl = history[nextIdx];
		setHistoryIdx(nextIdx);
		setAddressInput(nextUrl);
		setAddressError(null);
		setScanError(null);
		if (isBuiltinBrowserUrl(nextUrl)) setSniffedItems(getBuiltinResourcesForUrl(nextUrl));
		else setSniffedItems([]);
	};
	const handleReload = () => {
		if (builtin) setSniffedItems(getBuiltinResourcesForUrl(currentUrl));
		else {
			setIframeKey((k) => k + 1);
			scanExternalPage(currentUrl);
		}
	};
	const isBookmarked = import_react.useMemo(() => DEFAULT_BOOKMARKS.some((b) => b.url === currentUrl) || customBookmarks.some((b) => b.url === currentUrl), [customBookmarks, currentUrl]);
	const handleToggleBookmark = () => {
		if (DEFAULT_BOOKMARKS.some((b) => b.url === currentUrl)) return;
		if (customBookmarks.some((b) => b.url === currentUrl)) {
			setCustomBookmarks((prev) => prev.filter((b) => b.url !== currentUrl));
			onNotify(t.browserRemovedBookmark, "info");
		} else {
			let title = currentUrl;
			try {
				title = new URL(currentUrl).hostname.replace(/^www\./, "");
			} catch {}
			setCustomBookmarks((prev) => [...prev, {
				id: `bm-${Date.now()}`,
				title,
				url: currentUrl
			}]);
			onNotify(t.browserAddedBookmark, "success");
		}
	};
	const getResourceQuality = (resource) => selectedQualities[resource.id] ?? (resource.url.includes("quality=720p") ? "720p" : defaultVideoQuality);
	const resolveResourceSubtitleUrl = (resource, format) => {
		const sampleMatch = resource.url.match(/\/api\/sample\/([^/?#]+)/i);
		if (resource.isSample && sampleMatch?.[1] && resource.category === "video") return buildSampleSubtitleUrl(sampleMatch[1], format);
		return resource.subtitleUrl ?? null;
	};
	const queueSubtitleOnly = (resource, format, announce = true) => {
		const subUrl = resolveResourceSubtitleUrl(resource, format);
		if (!subUrl) return false;
		const isVideo = resource.category === "video";
		const quality = isVideo ? getResourceQuality(resource) : void 0;
		const videoName = isVideo && quality ? applyQualityToFilename(resource.filename, quality) : resource.filename;
		const ext = subUrl.toLowerCase().includes(".vtt") || subUrl.includes("format=vtt") ? "vtt" : subUrl.toLowerCase().includes(".srt") || subUrl.includes("format=srt") ? "srt" : format;
		const subFilename = buildSubtitleFilename(videoName, resource.subtitleLang || "fa", ext);
		onQueueResource({
			url: subUrl,
			filename: subFilename,
			category: "document",
			mimeType: ext === "vtt" ? "text/vtt" : "application/x-subrip",
			totalBytes: null,
			supportsRange: Boolean(resource.isSample),
			startImmediately: true,
			isSample: Boolean(resource.isSample && subUrl.startsWith("/api/subtitle/"))
		});
		if (announce) onNotify(t.subtitleQueuedToast(subFilename), "success");
		return true;
	};
	const queueSingleResource = (resource, announce = true, withSubOverride, formatOverride) => {
		const isVideo = resource.category === "video";
		const quality = isVideo ? getResourceQuality(resource) : void 0;
		const qualityMeta = quality ? getVideoQualityMeta(quality) : null;
		const finalUrl = isVideo && resource.isSample && quality ? updateUrlQuality(resource.url, quality) : resource.url;
		const finalName = isVideo && quality ? applyQualityToFilename(resource.filename, quality) : resource.filename;
		const finalSize = isVideo && resource.baseSizeBytes && quality ? estimateVideoSizeForQuality(resource.baseSizeBytes, quality) : resource.sizeBytes ?? null;
		onQueueResource({
			url: finalUrl,
			filename: finalName,
			category: resource.category,
			mimeType: isVideo && qualityMeta ? qualityMeta.mimeType : resource.mimeHint,
			totalBytes: finalSize,
			supportsRange: Boolean(resource.isSample),
			startImmediately: true,
			isSample: resource.isSample,
			videoQuality: quality,
			baseSizeBytes: isVideo ? resource.baseSizeBytes : void 0
		});
		const shouldSub = isVideo && (withSubOverride ?? includePersianSub);
		const chosenFmt = formatOverride ?? subtitleFormat;
		let queuedSub = false;
		let autoStarted = false;
		if (shouldSub) {
			const plan = resolveAutoTranslateRequest({
				mediaUrl: finalUrl,
				subtitleUrl: resolveResourceSubtitleUrl(resource, chosenFmt) ?? void 0,
				subtitleLang: resource.subtitleLang,
				filename: finalName,
				isSample: resource.isSample,
				style: "faithful"
			});
			if (plan.action === "use_existing_fa") queuedSub = queueSubtitleOnly(resource, chosenFmt, false);
			else if (plan.action === "translate_subtitle" || plan.action === "translate_media") {
				autoStarted = true;
				onNotify(t.autoTranslatingToast(finalName), "info");
				executeAutoTranslate(plan).then((outcome) => {
					if (outcome.ok) {
						const dl = getTranslatedDownloadUrl(outcome.data, chosenFmt);
						onQueueResource({
							url: dl.url,
							filename: dl.filename,
							category: "document",
							mimeType: dl.mimeType,
							totalBytes: null,
							supportsRange: true,
							startImmediately: true,
							isSample: true
						});
						onNotify(t.autoTranslatedToast(finalName, outcome.data.sourceLanguage), "success");
					} else if (outcome.error !== "Cancelled") onNotify(t.autoTranslateFailedToast(outcome.error), "error");
				});
			}
		}
		if (announce && !autoStarted) onNotify(queuedSub ? t.videoAndSubQueuedToast(finalName, chosenFmt) : t.browserQueuedToast(finalName), "success");
	};
	const handleDownloadAll = () => {
		if (sniffedItems.length === 0) return;
		for (const resource of sniffedItems) queueSingleResource(resource, false);
		onNotify(t.browserQueuedAllToast(sniffedItems.length), "success");
	};
	return /* @__PURE__ */ import_jsx_runtime.jsxs("section", {
		"aria-label": t.browserTitle,
		className: "flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[calc(100vh-140px)]",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-2",
				children: [
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: handleBack,
										disabled: historyIdx <= 0,
										"aria-label": t.browserBack,
										title: t.browserBack,
										className: "p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowLeft, { className: "w-4 h-4 rtl:rotate-180" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: handleForward,
										disabled: historyIdx >= history.length - 1,
										"aria-label": t.browserForward,
										title: t.browserForward,
										className: "p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { className: "w-4 h-4 rtl:rotate-180" })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: handleReload,
										"aria-label": t.browserReload,
										title: t.browserReload,
										className: "p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(RotateCw, { className: `w-4 h-4 ${scanning ? "animate-spin" : ""}` })
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => navigateTo(BROWSER_HOME_URL),
										"aria-label": t.browserHome,
										title: t.browserHome,
										className: "p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer transition-colors",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(House, { className: "w-4 h-4" })
									})
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
								onSubmit: (e) => {
									e.preventDefault();
									navigateTo(addressInput);
								},
								className: "flex-1 min-w-[220px] flex items-center gap-1.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative flex-1 min-w-0",
									dir: "ltr",
									children: [
										builtin ? /* @__PURE__ */ import_jsx_runtime.jsx(Globe, {
											className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
											"aria-hidden": "true"
										}) : /* @__PURE__ */ import_jsx_runtime.jsx(Lock, {
											className: "w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											type: "text",
											dir: "ltr",
											value: addressInput,
											onChange: (e) => {
												setAddressInput(e.target.value);
												if (addressError) setAddressError(null);
											},
											placeholder: t.browserAddressPlaceholder,
											"aria-label": t.browserAddressAria,
											className: "w-full pl-9 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-600 text-left"
										}),
										!builtin && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: handleToggleBookmark,
											"aria-label": isBookmarked ? t.browserBookmarkRemove : t.browserBookmarkAdd,
											title: isBookmarked ? t.browserBookmarkRemove : t.browserBookmarkAdd,
											className: "absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-amber-500 cursor-pointer",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Star, { className: `w-3.5 h-3.5 ${isBookmarked ? "fill-amber-400 text-amber-400" : ""}` })
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "submit",
									className: "px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0",
									children: t.browserGo
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [
									!builtin && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => void scanExternalPage(currentUrl),
										disabled: scanning,
										className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-60 whitespace-nowrap",
										children: [scanning ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-teal-500" }) : /* @__PURE__ */ import_jsx_runtime.jsx(SearchCheck, { className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: scanning ? t.browserScanning : t.browserScanLinks })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => onOpenTranslator({ mode: "media" }),
										className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-teal-700 dark:text-teal-300 cursor-pointer whitespace-nowrap transition-colors",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Languages, {
											className: "w-3.5 h-3.5 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorBtnShort })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => setGrabberOpen((prev) => !prev),
										"aria-expanded": grabberOpen,
										className: `flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${sniffedItems.length > 0 ? "bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white" : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, {
											className: "w-3.5 h-3.5 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "tabular-nums",
											children: t.browserGrabberBtn(sniffedItems.length)
										})]
									})
								]
							})
						]
					}),
					addressError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
						role: "alert",
						className: "px-1 text-xs text-rose-600 dark:text-rose-400",
						children: addressError
					}),
					/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-1.5 overflow-x-auto pb-0.5",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsx(Bookmark, {
								className: "w-3.5 h-3.5 text-slate-400 shrink-0 me-1",
								"aria-hidden": "true"
							}),
							DEFAULT_BOOKMARKS.map((bm) => {
								const active = currentUrl === bm.url;
								return /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => navigateTo(bm.url),
									className: `px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${active ? "bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"}`,
									children: getBookmarkDisplayTitle(bm)
								}, bm.id);
							}),
							customBookmarks.map((bm) => {
								const active = currentUrl === bm.url;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: `flex items-center gap-1 px-2.5 py-1 rounded-md text-xs whitespace-nowrap shrink-0 ${active ? "bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => navigateTo(bm.url),
										className: "cursor-pointer truncate max-w-[140px]",
										children: bm.title
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: () => setCustomBookmarks((prev) => prev.filter((item) => item.id !== bm.id)),
										"aria-label": t.browserBookmarkRemove,
										className: "opacity-60 hover:opacity-100 cursor-pointer",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-3 h-3" })
									})]
								}, bm.id);
							})
						]
					})
				]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex-1 flex flex-col lg:flex-row min-h-0",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex-1 min-w-0 flex flex-col bg-slate-50/40 dark:bg-slate-950/40",
					children: [
						currentUrl === "fluxget://home" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-6 sm:p-10 max-w-4xl mx-auto w-full space-y-8",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
										className: "text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100",
										children: t.browserStartHeading
									}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed",
										children: t.browserStartSub
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
										className: "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400",
										children: t.browserDemoSites
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "grid grid-cols-1 md:grid-cols-2 gap-4",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => navigateTo("fluxget://media"),
											className: "group text-start p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer space-y-3",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("div", {
													className: "w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center",
													children: /* @__PURE__ */ import_jsx_runtime.jsx(SquarePlay, { className: "w-5 h-5" })
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h4", {
													className: "text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors",
													children: t.browserMediaHubTitle
												}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed",
													children: t.browserMediaHubDesc
												})] }),
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserOpenSite }), /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { className: "w-3.5 h-3.5 rtl:rotate-180" })]
												})
											]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => navigateTo("fluxget://library"),
											className: "group text-start p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer space-y-3",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("div", {
													className: "w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400 flex items-center justify-center",
													children: /* @__PURE__ */ import_jsx_runtime.jsx(FolderArchive, { className: "w-5 h-5" })
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h4", {
													className: "text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors",
													children: t.browserLibraryTitle
												}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed",
													children: t.browserLibraryDesc
												})] }),
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserOpenSite }), /* @__PURE__ */ import_jsx_runtime.jsx(ArrowRight, { className: "w-3.5 h-3.5 rtl:rotate-180" })]
												})
											]
										})]
									})]
								}),
								customBookmarks.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "space-y-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
										className: "text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400",
										children: t.browserBookmarksHeading
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
										children: customBookmarks.map((bm) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => navigateTo(bm.url),
											className: "text-start p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 cursor-pointer transition-colors",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-xs font-semibold text-slate-900 dark:text-slate-100 truncate",
												children: bm.title
											}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
												dir: "ltr",
												className: "mt-0.5 text-[11px] font-mono text-slate-400 truncate",
												children: bm.url
											})]
										}, bm.id))
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-[11px] text-slate-400 dark:text-slate-500",
									children: t.browserScopeNote
								})
							]
						}),
						currentUrl === "fluxget://media" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-6 max-w-4xl mx-auto w-full space-y-6",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "text-lg font-bold text-slate-900 dark:text-slate-100",
									children: t.browserMediaHubTitle
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
									children: t.browserMediaHubDesc
								})] }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
										className: "flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												type: "checkbox",
												checked: includePersianSub,
												onChange: (e) => setIncludePersianSub(e.target.checked),
												className: "w-3.5 h-3.5 rounded accent-teal-700 cursor-pointer"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx(Captions, {
												className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0",
												"aria-hidden": "true"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.includePersianSubLabel })
										]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "flex items-center gap-1 ps-2 border-s border-slate-200 dark:border-slate-700",
										dir: "ltr",
										children: ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											"aria-pressed": subtitleFormat === fmt,
											onClick: () => setSubtitleFormat(fmt),
											className: `px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${subtitleFormat === fmt ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500" : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
											children: `.${fmt}`
										}, fmt))
									})]
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-4",
								children: BUILTIN_MEDIA_RESOURCES.map((res) => {
									const isVideo = res.category === "video";
									const q = getResourceQuality(res);
									const displaySize = isVideo && res.baseSizeBytes ? estimateVideoSizeForQuality(res.baseSizeBytes, q) : res.sizeBytes;
									return /* @__PURE__ */ import_jsx_runtime.jsxs("article", {
										className: "rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex items-start gap-3",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
													className: "w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ import_jsx_runtime.jsx(FileTypeIcon, {
														category: res.category,
														className: "w-5 h-5"
													})
												}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
													className: "min-w-0 flex-1",
													children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
														className: "text-sm font-bold text-slate-900 dark:text-slate-100",
														children: language === "fa" ? res.titleFa : res.titleEn
													}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
														dir: "ltr",
														className: `text-[11px] font-mono text-slate-400 truncate mt-0.5 ${direction === "rtl" ? "text-right" : "text-left"}`,
														children: res.filename
													})]
												})]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												className: "text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1",
												children: language === "fa" ? res.descFa : res.descEn
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800",
												children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
													className: "flex items-center gap-2",
													children: [
														isVideo && /* @__PURE__ */ import_jsx_runtime.jsx("select", {
															value: q,
															dir: "ltr",
															"aria-label": t.selectQualityAria(res.filename),
															onChange: (e) => setSelectedQualities((prev) => ({
																...prev,
																[res.id]: e.target.value
															})),
															className: "px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-700 dark:text-teal-300 cursor-pointer",
															children: VIDEO_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: opt.id,
																children: t.qualityLabels[opt.id].selectLabel
															}, opt.id))
														}),
														/* @__PURE__ */ import_jsx_runtime.jsx("span", {
															dir: "ltr",
															className: "text-[11px] font-mono tabular-nums text-slate-400",
															children: formatBytes(displaySize, 1, language)
														}),
														isVideo && res.subtitleUrl && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
															"aria-hidden": "true",
															className: "text-[11px] text-slate-500",
															children: "·"
														}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
															className: "text-[10px] font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap",
															children: t.subtitleBadgeFa
														})] })
													]
												}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
													className: "flex items-center gap-1.5",
													children: [isVideo && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														type: "button",
														onClick: () => setPlayingResource(res),
														className: "flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap",
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.watchVideoBtn })]
													}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
														type: "button",
														onClick: () => queueSingleResource(res),
														className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap",
														children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserDownloadBtn })]
													})]
												})]
											})
										]
									}, res.id);
								})
							})]
						}),
						currentUrl === "fluxget://library" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-6 max-w-4xl mx-auto w-full space-y-5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "pb-4 border-b border-slate-200 dark:border-slate-800",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
									className: "text-lg font-bold text-slate-900 dark:text-slate-100",
									children: t.browserLibraryTitle
								}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
									children: t.browserLibraryDesc
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden",
								children: BUILTIN_LIBRARY_RESOURCES.map((res) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-start gap-3 min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(FileTypeIcon, {
												category: res.category,
												className: "w-5 h-5"
											})
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
													className: "text-sm font-bold text-slate-900 dark:text-slate-100",
													children: language === "fa" ? res.titleFa : res.titleEn
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("p", {
													className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
													children: language === "fa" ? res.descFa : res.descEn
												}),
												/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
													className: "mt-1 flex items-center gap-2 text-[11px] text-slate-400",
													children: [
														/* @__PURE__ */ import_jsx_runtime.jsx("span", {
															dir: "ltr",
															className: "font-mono",
															children: res.filename
														}),
														/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "·" }),
														/* @__PURE__ */ import_jsx_runtime.jsx("span", {
															dir: "ltr",
															className: "font-mono tabular-nums",
															children: formatBytes(res.sizeBytes, 1, language)
														})
													]
												})
											]
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => queueSingleResource(res),
										className: "flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserDownloadBtn })]
									})]
								}, res.id))
							})]
						}),
						!builtin && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex-1 flex flex-col min-h-[420px]",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "px-4 py-2.5 bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "leading-relaxed",
										children: t.browserExternalNotice
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("a", {
										href: currentUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserOpenExternal }), /* @__PURE__ */ import_jsx_runtime.jsx(ExternalLink, { className: "w-3 h-3" })]
									})]
								}),
								scanError && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "px-4 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300",
									children: scanError
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("iframe", {
									src: currentUrl,
									title: t.browserTitle,
									sandbox: "allow-scripts allow-same-origin allow-forms",
									referrerPolicy: "no-referrer",
									className: "flex-1 w-full bg-white min-h-[480px]"
								}, `${currentUrl}-${iframeKey}`)
							]
						})
					]
				}), grabberOpen && /* @__PURE__ */ import_jsx_runtime.jsxs("aside", {
					dir: direction,
					"aria-label": t.browserGrabberTitle,
					className: "w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-s border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col max-h-[420px] lg:max-h-none",
					children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
									className: "text-xs font-bold text-slate-900 dark:text-slate-100 truncate",
									children: t.browserGrabberTitle
								}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
									type: "button",
									onClick: () => setGrabberOpen(false),
									"aria-label": t.close,
									className: "p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer",
									children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-4 h-4" })
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
									className: "flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "checkbox",
										checked: includePersianSub,
										onChange: (e) => setIncludePersianSub(e.target.checked),
										className: "w-3.5 h-3.5 rounded accent-teal-700 cursor-pointer"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "truncate",
										children: t.subtitleBadgeFa
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "flex items-center gap-1",
									dir: "ltr",
									children: ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										"aria-pressed": subtitleFormat === fmt,
										onClick: () => setSubtitleFormat(fmt),
										className: `px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border cursor-pointer ${subtitleFormat === fmt ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}`,
										children: `.${fmt}`
									}, fmt))
								})]
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80",
							children: sniffedItems.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "p-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center",
								children: t.browserGrabberEmpty
							}) : sniffedItems.map((res) => {
								const isVideo = res.category === "video";
								const q = getResourceQuality(res);
								const displaySize = isVideo && res.baseSizeBytes ? estimateVideoSizeForQuality(res.baseSizeBytes, q) : res.sizeBytes;
								return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-3.5 space-y-2.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-start gap-2.5 min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "w-8 h-8 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(FileTypeIcon, {
												category: res.category,
												className: "w-4 h-4"
											})
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "min-w-0 flex-1",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
												dir: "ltr",
												title: res.filename,
												className: `text-xs font-semibold text-slate-900 dark:text-slate-100 truncate ${direction === "rtl" ? "text-right" : "text-left"}`,
												children: res.filename
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: res.sourceTag === "subtitle" ? t.subtitleTrackLabel : t.categoryLabels[res.category] }),
													displaySize ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "·" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
														dir: "ltr",
														className: "font-mono tabular-nums",
														children: formatBytes(displaySize, 1, language)
													})] }) : null,
													(res.subtitleLang === "fa" || res.subtitleUrl) && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "·" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
														className: "text-teal-600 dark:text-teal-400 font-medium",
														children: t.subtitleBadgeFa
													})] })
												]
											})]
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between gap-2",
										children: [isVideo ? /* @__PURE__ */ import_jsx_runtime.jsx("select", {
											value: q,
											dir: "ltr",
											"aria-label": t.selectQualityAria(res.filename),
											onChange: (e) => setSelectedQualities((prev) => ({
												...prev,
												[res.id]: e.target.value
											})),
											className: "px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-700 dark:text-teal-300 cursor-pointer",
											children: VIDEO_QUALITY_OPTIONS.map((opt) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: opt.id,
												children: t.qualityLabels[opt.id].selectLabel
											}, opt.id))
										}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", {}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center gap-1",
											children: [isVideo && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => setPlayingResource(res),
												"aria-label": `${t.watchVideoBtn} ${res.filename}`,
												title: t.watchVideoBtn,
												className: "p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-teal-700 dark:text-teal-400 cursor-pointer",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-3 h-3" })
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: () => queueSingleResource(res),
												className: "flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3 h-3" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserDownloadBtn })]
											})]
										})]
									})]
								}, res.id);
							})
						}),
						sniffedItems.length > 1 && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "p-3 border-t border-slate-100 dark:border-slate-800",
							children: /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: handleDownloadAll,
								className: "w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:opacity-90 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer transition-opacity",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.browserDownloadAll(sniffedItems.length) })]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(VideoPlayerModal, {
				resource: playingResource && playerOverrideVttUrl ? {
					...playingResource,
					subtitleUrl: playerOverrideVttUrl,
					subtitleLang: "fa",
					subtitleLabel: "فارسی"
				} : playingResource,
				quality: playingResource ? getResourceQuality(playingResource) : defaultVideoQuality,
				includePersianSub,
				subtitleFormat,
				language,
				t,
				overrideCues: playerOverrideCues,
				onClose: () => setPlayingResource(null),
				onChangeQuality: (nextQ) => {
					if (!playingResource) return;
					setSelectedQualities((prev) => ({
						...prev,
						[playingResource.id]: nextQ
					}));
				},
				onTogglePersianSub: setIncludePersianSub,
				onChangeSubtitleFormat: setSubtitleFormat,
				onDownloadVideo: (res, withSub, fmt) => queueSingleResource(res, true, withSub, fmt),
				onDownloadSubtitleOnly: (res, fmt) => {
					queueSubtitleOnly(res, fmt, true);
				},
				onOpenTranslator: (res) => {
					onOpenTranslator({
						mode: res.isSample ? "media" : res.subtitleUrl ? "subtitles" : "media",
						mediaUrl: res.url,
						subtitleUrl: res.subtitleUrl,
						filename: res.filename,
						fromPlayer: true
					});
				}
			})
		]
	});
}
// src/components/SubtitleTranslatorModal.tsx
var MAX_MEDIA_BYTES = 4294967296;
var MAX_SUBTITLE_FILE_BYTES = 2097152;
function getJobPhaseLabel(job, t) {
	switch (job.phase) {
		case "downloading": return t.jobPhaseDownloading;
		case "probing": return t.jobPhaseProbing;
		case "extracting_subtitles": return t.jobPhaseExtractingSubtitles;
		case "extracting_audio": return t.jobPhaseExtractingAudio;
		case "translating": return t.jobPhaseTranslating(job.completedUnits, job.totalUnits);
		default: return t.translatorRunningBtn;
	}
}
function uploadMediaStream(params) {
	const { file, style, onProgress, onXhrCreated } = params;
	const query = new URLSearchParams({
		filename: file.name || "video.mp4",
		style
	});
	return new Promise((resolve) => {
		const xhr = new XMLHttpRequest();
		onXhrCreated(xhr);
		xhr.open("POST", `/api/translate/jobs/upload?${query.toString()}`, true);
		xhr.setRequestHeader("Content-Type", "application/octet-stream");
		xhr.upload.onprogress = (ev) => {
			if (ev.lengthComputable && ev.total > 0) onProgress(Math.min(100, Math.round(ev.loaded / ev.total * 100)));
		};
		xhr.onload = () => {
			try {
				const json = JSON.parse(xhr.responseText || "{}");
				if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.job) resolve({
					ok: true,
					job: json.job
				});
				else resolve({
					ok: false,
					error: json.error || `Upload failed (HTTP ${xhr.status}).`
				});
			} catch {
				resolve({
					ok: false,
					error: "Invalid response from upload endpoint."
				});
			}
		};
		xhr.onerror = () => resolve({
			ok: false,
			error: "Network error while uploading video."
		});
		xhr.onabort = () => resolve({
			ok: false,
			error: "Cancelled",
			cancelled: true
		});
		xhr.send(file);
	});
}
function readFileAsText(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result || ""));
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Failed to read subtitle file."));
		reader.readAsText(file, "utf-8");
	});
}
function SubtitleTranslatorModal({ open, initial, language, t, onClose, onQueueTranslatedSubtitle, onApplyToPlayer }) {
	const [mode, setMode] = import_react.useState("media");
	const [style, setStyle] = import_react.useState("faithful");
	const [outputFormat, setOutputFormat] = import_react.useState("srt");
	const [mediaFile, setMediaFile] = import_react.useState(null);
	const [mediaUrl, setMediaUrl] = import_react.useState("");
	const [subtitleText, setSubtitleText] = import_react.useState("");
	const [subtitleUrl, setSubtitleUrl] = import_react.useState("");
	const [subtitleFilename, setSubtitleFilename] = import_react.useState("subtitle.srt");
	const [loading, setLoading] = import_react.useState(false);
	const [uploading, setUploading] = import_react.useState(false);
	const [uploadPercent, setUploadPercent] = import_react.useState(0);
	const [activeJob, setActiveJob] = import_react.useState(null);
	const [error, setError] = import_react.useState(null);
	const [result, setResult] = import_react.useState(null);
	const [editedCues, setEditedCues] = import_react.useState([]);
	const [copied, setCopied] = import_react.useState(false);
	const mediaInputRef = import_react.useRef(null);
	const subInputRef = import_react.useRef(null);
	const abortRef = import_react.useRef(null);
	const xhrRef = import_react.useRef(null);
	const cancelOngoingJob = () => {
		if (xhrRef.current) {
			xhrRef.current.abort();
			xhrRef.current = null;
		}
		if (abortRef.current) {
			abortRef.current.abort();
			abortRef.current = null;
		}
		if (activeJob?.jobId) fetch(`/api/translate/jobs/${encodeURIComponent(activeJob.jobId)}/cancel`, { method: "POST" }).catch(() => {});
		setUploading(false);
		setUploadPercent(0);
		setActiveJob(null);
		setLoading(false);
	};
	import_react.useEffect(() => {
		if (!open) {
			if (xhrRef.current) {
				xhrRef.current.abort();
				xhrRef.current = null;
			}
			if (abortRef.current) {
				abortRef.current.abort();
				abortRef.current = null;
			}
			return;
		}
		setError(null);
		setResult(null);
		setEditedCues([]);
		setCopied(false);
		setMediaFile(null);
		setUploading(false);
		setUploadPercent(0);
		setActiveJob(null);
		setLoading(false);
		if (initial?.mode === "subtitles" || !initial?.mediaUrl && initial?.subtitleUrl) setMode("subtitles");
		else setMode(initial?.mode ?? "media");
		const cleanMediaUrl = initial?.mediaUrl && !initial.mediaUrl.startsWith("/api/sample/") ? initial.mediaUrl : "";
		const cleanSubUrl = initial?.subtitleUrl && !initial.subtitleUrl.startsWith("/api/subtitle/") ? initial.subtitleUrl : "";
		setMediaUrl(cleanMediaUrl);
		setSubtitleUrl(cleanSubUrl);
		setSubtitleFilename(initial?.filename || "subtitle.srt");
		setSubtitleText("");
	}, [open, initial]);
	import_react.useEffect(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onClose]);
	const activeFilename = import_react.useMemo(() => {
		if (result) return outputFormat === "vtt" ? result.vttFilename : result.srtFilename;
		return buildSubtitleFilename(mode === "media" ? mediaFile?.name || initial?.filename || "video.mp4" : subtitleFilename || "subtitle.srt", "fa", outputFormat);
	}, [
		result,
		outputFormat,
		mode,
		mediaFile,
		initial?.filename,
		subtitleFilename
	]);
	const formattedOutput = import_react.useMemo(() => {
		if (editedCues.length === 0) return "";
		return outputFormat === "vtt" ? buildVttContent(editedCues) : buildSrtContent(editedCues);
	}, [editedCues, outputFormat]);
	if (!open) return null;
	const handlePickMediaFile = (file) => {
		if (!file) return;
		setError(null);
		if (file.size > MAX_MEDIA_BYTES) {
			setError(t.translatorFileTooLarge);
			setMediaFile(null);
			return;
		}
		setMediaFile(file);
		setMediaUrl("");
	};
	const handlePickSubFile = async (file) => {
		if (!file) return;
		setError(null);
		if (file.size > MAX_SUBTITLE_FILE_BYTES) {
			setError("Subtitle file exceeds 2 MB.");
			return;
		}
		try {
			const text = await readFileAsText(file);
			setSubtitleText(text);
			setSubtitleFilename(file.name);
			setSubtitleUrl("");
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to read subtitle file.");
		}
	};
	const handleRunTranslate = async () => {
		setError(null);
		setActiveJob(null);
		setUploadPercent(0);
		setUploading(false);
		setLoading(true);
		const controller = new AbortController();
		abortRef.current = controller;
		try {
			if (mode === "media") {
				let jobId = "";
				if (mediaFile) {
					setUploading(true);
					const uploadRes = await uploadMediaStream({
						file: mediaFile,
						style,
						onProgress: (pct) => setUploadPercent(pct),
						onXhrCreated: (xhr) => {
							xhrRef.current = xhr;
						}
					});
					xhrRef.current = null;
					setUploading(false);
					if (!uploadRes.ok) {
						if (!uploadRes.cancelled) setError(uploadRes.error);
						return;
					}
					jobId = uploadRes.job.jobId;
					setActiveJob(uploadRes.job);
				} else if (mediaUrl.trim()) {
					const res = await fetch("/api/translate/jobs/url", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							mediaUrl: mediaUrl.trim(),
							filename: initial?.filename || "video.mp4",
							style
						}),
						signal: controller.signal
					});
					const data = await res.json();
					if (!res.ok || !data.ok || !data.job) {
						setError(data.error || "Failed to start full-video translation.");
						return;
					}
					jobId = data.job.jobId;
					setActiveJob(data.job);
				} else {
					setError(t.translatorUploadMediaHint);
					return;
				}
				const polled = await pollTranslationJob(jobId, {
					signal: controller.signal,
					onProgress: (job) => setActiveJob(job)
				});
				if (!polled.ok) {
					if (polled.error !== "Cancelled") setError(polled.error);
					return;
				}
				const resolved = {
					id: polled.data.id,
					sourceLanguage: polled.data.sourceLanguage || "Unknown",
					cues: Array.isArray(polled.data.cues) ? polled.data.cues : [],
					srtFilename: polled.data.srtFilename || "video.fa.srt",
					vttFilename: polled.data.vttFilename || "video.fa.vtt",
					srtUrl: polled.data.srtUrl || `/api/subtitle/translated/${polled.data.id}?format=srt`,
					vttUrl: polled.data.vttUrl || `/api/subtitle/translated/${polled.data.id}?format=vtt`,
					usedEmbeddedSub: polled.data.usedEmbeddedSub
				};
				setResult(resolved);
				setEditedCues(resolved.cues);
			} else {
				if (!subtitleText.trim() && !subtitleUrl.trim()) {
					setError(t.translatorSubTextLabel);
					return;
				}
				const res = await fetch("/api/translate/subtitles", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						style,
						filename: subtitleFilename || initial?.filename || "subtitle.srt",
						subtitleText: subtitleText.trim(),
						subtitleUrl: subtitleUrl.trim()
					}),
					signal: controller.signal
				});
				const data = await res.json();
				if (!res.ok || !data.ok || !data.id) {
					setError(data.error || "Translation request failed.");
					return;
				}
				const resolved = {
					id: data.id,
					sourceLanguage: data.sourceLanguage || "Unknown",
					cues: Array.isArray(data.cues) ? data.cues : [],
					srtFilename: data.srtFilename || "subtitle.fa.srt",
					vttFilename: data.vttFilename || "subtitle.fa.vtt",
					srtUrl: data.srtUrl || `/api/subtitle/translated/${data.id}?format=srt`,
					vttUrl: data.vttUrl || `/api/subtitle/translated/${data.id}?format=vtt`
				};
				setResult(resolved);
				setEditedCues(resolved.cues);
			}
		} catch (err) {
			if (!(err instanceof Error && err.name === "AbortError")) setError("Network error while contacting translation service.");
		} finally {
			abortRef.current = null;
			xhrRef.current = null;
			setUploading(false);
			setLoading(false);
			setActiveJob(null);
		}
	};
	const handleDownloadBlob = () => {
		if (!formattedOutput) return;
		const blob = new Blob([formattedOutput], { type: outputFormat === "vtt" ? "text/vtt;charset=utf-8" : "application/x-subrip;charset=utf-8" });
		const objectUrl = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = objectUrl;
		a.download = activeFilename;
		document.body.appendChild(a);
		a.click();
		a.remove();
		window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1e3);
	};
	const handleCopy = async () => {
		if (!formattedOutput) return;
		try {
			await navigator.clipboard.writeText(formattedOutput);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {}
	};
	const handleSendToQueue = () => {
		if (!result) return;
		onQueueTranslatedSubtitle({
			url: outputFormat === "vtt" ? result.vttUrl : result.srtUrl,
			filename: activeFilename,
			content: formattedOutput,
			format: outputFormat
		});
		onClose();
	};
	const styleOptions = [
		{
			id: "faithful",
			title: t.translatorStyleFaithful,
			desc: t.translatorStyleFaithfulDesc
		},
		{
			id: "colloquial",
			title: t.translatorStyleColloquial,
			desc: t.translatorStyleColloquialDesc
		},
		{
			id: "formal",
			title: t.translatorStyleFormal,
			desc: t.translatorStyleFormalDesc
		}
	];
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "subtitle-translator-title",
		children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
			type: "button",
			"aria-label": t.close,
			onClick: onClose,
			className: "fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
		}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-start gap-3 min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
							className: "w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-400 shrink-0",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Languages, {
								className: "w-5 h-5",
								"aria-hidden": "true"
							})
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								id: "subtitle-translator-title",
								className: "text-base font-bold text-slate-900 dark:text-slate-100",
								children: t.translatorTitle
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed",
								children: t.translatorSubtitle
							})]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t.close,
						className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex-1 overflow-y-auto px-6 py-4 space-y-4",
					children: [
						!result ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80",
								role: "tablist",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									role: "tab",
									"aria-selected": mode === "media",
									onClick: () => {
										setMode("media");
										setError(null);
									},
									className: `flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${mode === "media" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(FileAudio, {
										className: "w-3.5 h-3.5 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorTabMedia })]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
									type: "button",
									role: "tab",
									"aria-selected": mode === "subtitles",
									onClick: () => {
										setMode("subtitles");
										setError(null);
									},
									className: `flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${mode === "subtitles" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"}`,
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Captions, {
										className: "w-3.5 h-3.5 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorTabSubtitles })]
								})]
							}),
							mode === "media" ? /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										ref: mediaInputRef,
										type: "file",
										accept: "video/*,audio/*,.mkv,.avi,.mov,.m4a,.mp3,.wav,.ogg,.flac,.webm,.mp4",
										className: "hidden",
										onChange: (e) => handlePickMediaFile(e.target.files?.[0])
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => mediaInputRef.current?.click(),
										className: "w-full p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-950/60 transition-colors cursor-pointer flex flex-col items-center justify-center text-center gap-1.5",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx(Upload, {
												className: "w-5 h-5 text-teal-600 dark:text-teal-400",
												"aria-hidden": "true"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-xs font-semibold text-slate-800 dark:text-slate-100",
												children: mediaFile ? mediaFile.name : t.translatorUploadMediaLabel
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "text-[11px] text-slate-500 dark:text-slate-400",
												children: mediaFile ? formatBytes(mediaFile.size, 1, language) : t.translatorUploadMediaHint
											})
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "translator-media-url",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.translatorOrUrlLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "translator-media-url",
										type: "text",
										dir: "ltr",
										value: mediaUrl,
										onChange: (e) => {
											setMediaUrl(e.target.value);
											if (e.target.value.trim()) setMediaFile(null);
										},
										placeholder: t.translatorMediaUrlPlaceholder,
										className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
									})] })
								]
							}) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											htmlFor: "translator-sub-text",
											className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
											children: t.translatorSubTextLabel
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											ref: subInputRef,
											type: "file",
											accept: ".srt,.vtt,text/plain",
											className: "hidden",
											onChange: (e) => void handlePickSubFile(e.target.files?.[0])
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => subInputRef.current?.click(),
											className: "flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Upload, {
												className: "w-3.5 h-3.5 text-teal-600 dark:text-teal-400",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorUploadSubLabel })]
										})] })]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
										id: "translator-sub-text",
										rows: 6,
										dir: "ltr",
										value: subtitleText,
										onChange: (e) => setSubtitleText(e.target.value),
										placeholder: t.translatorSubTextPlaceholder,
										className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										htmlFor: "translator-sub-url",
										className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
										children: t.translatorOrUrlLabel
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										id: "translator-sub-url",
										type: "text",
										dir: "ltr",
										value: subtitleUrl,
										onChange: (e) => setSubtitleUrl(e.target.value),
										placeholder: t.translatorSubUrlPlaceholder,
										className: "w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
									})] })
								]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "block text-xs font-semibold text-slate-700 dark:text-slate-300",
									children: t.translatorStyleLabel
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
									role: "radiogroup",
									"aria-label": t.translatorStyleLabel,
									children: styleOptions.map((opt) => {
										const selected = style === opt.id;
										return /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											role: "radio",
											"aria-checked": selected,
											onClick: () => setStyle(opt.id),
											className: `p-3 rounded-lg border text-start transition-colors cursor-pointer ${selected ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-100" : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400"}`,
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "block text-xs font-semibold",
												children: opt.title
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "block text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed",
												children: opt.desc
											})]
										}, opt.id);
									})
								})]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex items-center justify-between pt-1",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
									className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
									children: t.subtitleFormatLabel
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "flex items-center gap-1.5",
									dir: "ltr",
									children: ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										"aria-pressed": outputFormat === fmt,
										onClick: () => setOutputFormat(fmt),
										className: `px-2.5 py-1 rounded text-xs font-mono font-semibold border cursor-pointer transition-colors ${outputFormat === fmt ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-200"}`,
										children: `.${fmt}`
									}, fmt))
								})]
							})
						] }) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-wrap items-center gap-2 text-xs",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: [t.translatorDetectedLabel, ":"]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											dir: "ltr",
											className: "font-mono font-semibold text-teal-700 dark:text-teal-400",
											children: `${result.sourceLanguage} → FA`
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											"aria-hidden": "true",
											className: "text-slate-500",
											children: "·"
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-slate-600 dark:text-slate-300 tabular-nums",
											children: t.translatorCuesCount(editedCues.length)
										}),
										result.usedEmbeddedSub && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-[11px] font-medium text-teal-800 dark:text-teal-300",
											children: t.jobEmbeddedSubNote
										})
									]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "flex items-center gap-1.5",
									dir: "ltr",
									children: ["srt", "vtt"].map((fmt) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										"aria-pressed": outputFormat === fmt,
										onClick: () => setOutputFormat(fmt),
										className: `px-2 py-0.5 rounded text-[11px] font-mono font-semibold border cursor-pointer ${outputFormat === fmt ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}`,
										children: `.${fmt}`
									}, fmt))
								})]
							}), editedCues.length === 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "py-10 text-center text-xs text-slate-500 dark:text-slate-400",
								children: t.translatorEmptyCues
							}) : /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden",
								children: editedCues.map((cue, idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-3 bg-slate-50/40 dark:bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 gap-2.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											dir: "ltr",
											className: "block text-[10px] font-mono tabular-nums text-slate-400",
											children: `#${idx + 1} · ${formatTimestampSrt(cue.startSec)} → ${formatTimestampSrt(cue.endSec)}`
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap",
											children: cue.sourceText || "—"
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("div", { children: /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
										rows: 2,
										dir: "rtl",
										"aria-label": `${t.translatorColPersian} #${idx + 1}`,
										value: cue.text,
										onChange: (e) => {
											const val = e.target.value;
											setEditedCues((prev) => prev.map((item, i) => i === idx ? {
												...item,
												text: val
											} : item));
										},
										className: "w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
									}) })]
								}, `${cue.index}-${cue.startSec}`))
							})]
						}),
						loading && (uploading || activeJob) && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-3 text-xs",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
										className: "flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 min-w-0",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
											className: "w-3.5 h-3.5 animate-spin text-teal-600 dark:text-teal-400 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "truncate",
											children: uploading ? t.jobPhaseUploading : activeJob ? getJobPhaseLabel(activeJob, t) : t.translatorRunningBtn
										})]
									}), /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										dir: "ltr",
										className: "font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400 shrink-0",
										children: `${uploading ? uploadPercent : activeJob?.percent ?? 0}%`
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsx("div", {
									role: "progressbar",
									"aria-valuemin": 0,
									"aria-valuemax": 100,
									"aria-valuenow": uploading ? uploadPercent : activeJob?.percent ?? 0,
									className: "w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden",
									children: /* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "h-full bg-teal-600 dark:bg-teal-500 transition-all duration-300",
										style: { width: `${Math.max(2, uploading ? uploadPercent : activeJob?.percent ?? 0)}%` }
									})
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "tabular-nums",
										children: !uploading && activeJob && activeJob.totalUnits > 0 ? `${activeJob.completedUnits} / ${activeJob.totalUnits}` : activeJob?.filename || mediaFile?.name || ""
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: cancelOngoingJob,
										className: "text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer",
										children: t.jobCancelBtn
									})]
								})
							]
						}),
						error && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							role: "alert",
							className: "flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(CircleAlert, {
								className: "w-4 h-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: error })]
						})
					]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0",
					children: !result ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						className: "px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
						children: t.cancel
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						disabled: loading,
						onClick: () => void handleRunTranslate(),
						className: "flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap",
						children: [loading ? /* @__PURE__ */ import_jsx_runtime.jsx(LoaderCircle, {
							className: "w-4 h-4 animate-spin",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ import_jsx_runtime.jsx(Languages, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: loading ? t.translatorRunningBtn : t.translatorRunBtn })]
					})] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
						type: "button",
						onClick: () => {
							setResult(null);
							setEditedCues([]);
							setError(null);
						},
						className: "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(RotateCcw, {
							className: "w-3.5 h-3.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorResetBtn })]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => void handleCopy(),
								disabled: editedCues.length === 0,
								className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50",
								children: [copied ? /* @__PURE__ */ import_jsx_runtime.jsx(Check, {
									className: "w-3.5 h-3.5 text-emerald-500",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ import_jsx_runtime.jsx(Copy, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorCopyBtn })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: handleDownloadBlob,
								disabled: editedCues.length === 0,
								className: "flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: `${t.translatorDownloadFileBtn} (.${outputFormat})` })]
							}),
							initial?.fromPlayer && onApplyToPlayer && editedCues.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: () => {
									onApplyToPlayer({
										cues: editedCues,
										vttUrl: result.vttUrl,
										sourceLanguage: result.sourceLanguage
									});
									onClose();
								},
								className: "flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-semibold cursor-pointer hover:bg-teal-100 dark:hover:bg-teal-900/60",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorApplyPlayerBtn })]
							}),
							/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								onClick: handleSendToQueue,
								disabled: editedCues.length === 0,
								className: "flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap",
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, {
									className: "w-3.5 h-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.translatorSendToQueueBtn })]
							})
						]
					})] })
				})
			]
		})]
	});
}
// src/App.tsx
var STORAGE_ITEMS_KEY = "bargir_downloads_v2";
var STORAGE_SETTINGS_KEY = "fluxget_settings_v1";
var LEGACY_SETTINGS_KEY = "bargir_settings_v3";
var SPARKLINE_POINTS = 36;
var MIN_MULTICONN_BYTES = 131072;
function loadSavedItems() {
	try {
		const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
		if (!raw) return createSeedDownloads();
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return createSeedDownloads();
		return parsed.map((item) => ({
			...item,
			status: item.status === "downloading" ? "paused" : item.status,
			speedBps: 0,
			etaSeconds: null,
			hasLocalBlob: false
		}));
	} catch {
		return createSeedDownloads();
	}
}
function normalizeSchedule(raw) {
	if (!raw || typeof raw !== "object") return DEFAULT_SCHEDULE;
	const hhmm = /^\d{2}:\d{2}$/;
	const validDays = Array.isArray(raw.days) ? raw.days.filter((d) => typeof d === "number" && d >= 0 && d <= 6) : DEFAULT_SCHEDULE.days;
	return {
		enabled: typeof raw.enabled === "boolean" ? raw.enabled : DEFAULT_SCHEDULE.enabled,
		startTime: typeof raw.startTime === "string" && hhmm.test(raw.startTime) ? raw.startTime : DEFAULT_SCHEDULE.startTime,
		stopEnabled: typeof raw.stopEnabled === "boolean" ? raw.stopEnabled : DEFAULT_SCHEDULE.stopEnabled,
		stopTime: typeof raw.stopTime === "string" && hhmm.test(raw.stopTime) ? raw.stopTime : DEFAULT_SCHEDULE.stopTime,
		days: validDays.length > 0 ? Array.from(new Set(validDays)) : DEFAULT_SCHEDULE.days
	};
}
function loadSavedSettings() {
	try {
		const raw = localStorage.getItem(STORAGE_SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
		if (!raw) return DEFAULT_SETTINGS;
		const parsed = JSON.parse(raw);
		return {
			maxConcurrent: typeof parsed.maxConcurrent === "number" ? Math.max(1, Math.min(6, parsed.maxConcurrent)) : DEFAULT_SETTINGS.maxConcurrent,
			connectionsPerDownload: typeof parsed.connectionsPerDownload === "number" ? Math.max(1, Math.min(32, Math.round(parsed.connectionsPerDownload))) : DEFAULT_SETTINGS.connectionsPerDownload,
			speedLimitKBps: typeof parsed.speedLimitKBps === "number" ? Math.max(0, parsed.speedLimitKBps) : DEFAULT_SETTINGS.speedLimitKBps,
			autoStartQueue: typeof parsed.autoStartQueue === "boolean" ? parsed.autoStartQueue : DEFAULT_SETTINGS.autoStartQueue,
			defaultVideoQuality: parsed.defaultVideoQuality && VIDEO_QUALITY_OPTIONS.some((opt) => opt.id === parsed.defaultVideoQuality) ? parsed.defaultVideoQuality : DEFAULT_SETTINGS.defaultVideoQuality,
			language: parsed.language === "fa" ? "fa" : "en",
			theme: parsed.theme === "light" ? "light" : "dark",
			schedule: normalizeSchedule(parsed.schedule)
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}
function triggerBrowserSave(blob, filename) {
	const objectUrl = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = objectUrl;
	anchor.download = sanitizeFilename(filename);
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
function buildDownloadEndpoint(item) {
	if (item.isSample || item.url.startsWith("/api/sample/") || item.url.startsWith("/api/subtitle/")) return item.url;
	return `/api/download?${new URLSearchParams({
		url: item.url,
		filename: item.filename
	}).toString()}`;
}
function App() {
	const [items, setItems] = import_react.useState(() => loadSavedItems());
	const [settings, setSettings] = import_react.useState(() => loadSavedSettings());
	const [samples, setSamples] = import_react.useState([]);
	const [activeTab, setActiveTab] = import_react.useState("downloads");
	const [statusFilter, setStatusFilter] = import_react.useState("all");
	const [categoryFilter, setCategoryFilter] = import_react.useState("all");
	const [searchQuery, setSearchQuery] = import_react.useState("");
	const [sortField, setSortField] = import_react.useState("createdAt");
	const [sortDirection, setSortDirection] = import_react.useState("desc");
	const [selectedIds, setSelectedIds] = import_react.useState(() => /* @__PURE__ */ new Set());
	const [inspectId, setInspectId] = import_react.useState(null);
	const [addModalOpen, setAddModalOpen] = import_react.useState(false);
	const [addModalTab, setAddModalTab] = import_react.useState("single");
	const [addModalInitialUrl, setAddModalInitialUrl] = import_react.useState("");
	const [quickUrl, setQuickUrl] = import_react.useState("");
	const [quickUrlError, setQuickUrlError] = import_react.useState(null);
	const [settingsOpen, setSettingsOpen] = import_react.useState(false);
	const [schedulerOpen, setSchedulerOpen] = import_react.useState(false);
	const [translatorOpen, setTranslatorOpen] = import_react.useState(false);
	const [translatorInitial, setTranslatorInitial] = import_react.useState(null);
	const [playerOverrideCues, setPlayerOverrideCues] = import_react.useState(null);
	const [playerOverrideVttUrl, setPlayerOverrideVttUrl] = import_react.useState(null);
	const [mobileMenuOpen, setMobileMenuOpen] = import_react.useState(false);
	const [speedHistory, setSpeedHistory] = import_react.useState(() => new Array(SPARKLINE_POINTS).fill(0));
	const [toast, setToast] = import_react.useState(null);
	const transfersRef = import_react.useRef(/* @__PURE__ */ new Map());
	const itemsRef = import_react.useRef(items);
	const settingsRef = import_react.useRef(settings);
	const toastTimerRef = import_react.useRef(null);
	const lastScheduleKeyRef = import_react.useRef("");
	itemsRef.current = items;
	settingsRef.current = settings;
	const t = import_react.useMemo(() => getTranslations(settings.language), [settings.language]);
	const direction = getDirection(settings.language);
	const tRef = import_react.useRef(t);
	tRef.current = t;
	const showToast = import_react.useCallback((message, tone = "info") => {
		setToast({
			message,
			tone
		});
		if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
		toastTimerRef.current = window.setTimeout(() => {
			setToast(null);
		}, 3200);
	}, []);
	const handleChangeLanguage = import_react.useCallback((language) => {
		setSettings((prev) => ({
			...prev,
			language
		}));
		setQuickUrlError(null);
	}, []);
	import_react.useEffect(() => {
		const root = document.documentElement;
		if (settings.theme === "dark") root.classList.add("dark");
		else root.classList.remove("dark");
		root.lang = settings.language;
		root.dir = direction;
		document.title = t.docTitle;
		try {
			localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
		} catch {}
	}, [
		settings,
		direction,
		t.docTitle
	]);
	import_react.useEffect(() => {
		try {
			const serializable = items.map(({ hasLocalBlob: _b, speedBps: _s, etaSeconds: _e, ...rest }) => ({
				...rest,
				speedBps: 0,
				etaSeconds: null
			}));
			localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(serializable));
		} catch {}
	}, [items]);
	import_react.useEffect(() => {
		let active = true;
		fetch("/api/samples").then((res) => res.ok ? res.json() : null).then((data) => {
			if (active && data && Array.isArray(data.samples)) setSamples(data.samples);
		}).catch(() => {});
		return () => {
			active = false;
		};
	}, []);
	import_react.useEffect(() => {
		const id = window.setInterval(() => {
			const currentSpeed = itemsRef.current.reduce((sum, item) => item.status === "downloading" ? sum + item.speedBps : sum, 0);
			setSpeedHistory((prev) => {
				if (currentSpeed === 0 && prev.every((v) => v === 0)) return prev;
				return [...prev.slice(1), currentSpeed];
			});
		}, 350);
		return () => window.clearInterval(id);
	}, []);
	import_react.useEffect(() => {
		const transfers = transfersRef.current;
		return () => {
			for (const entry of transfers.values()) entry.controller?.abort();
			if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
		};
	}, []);
	const getRuntime = (id) => {
		let rt = transfersRef.current.get(id);
		if (!rt) {
			rt = {
				chunks: [],
				received: 0,
				segmentBuffers: /* @__PURE__ */ new Map(),
				segments: [],
				totalBytes: null,
				controller: null,
				blob: null
			};
			transfersRef.current.set(id, rt);
		}
		return rt;
	};
	const startDownload = import_react.useCallback(async (id) => {
		const target = itemsRef.current.find((i) => i.id === id);
		if (!target || target.status === "downloading") return;
		if (target.torrentMeta && !target.torrentMeta.webSeedUrl) {
			showToast(tRef.current.torrentWebNotice, "info");
			return;
		}
		const rt = getRuntime(id);
		rt.controller?.abort();
		const controller = new AbortController();
		rt.controller = controller;
		const desiredConns = Math.max(1, Math.min(32, target.connections ?? settingsRef.current.connectionsPerDownload ?? 8));
		const endpoint = target.torrentMeta?.webSeedUrl ? `/api/download?${new URLSearchParams({
			url: target.torrentMeta.webSeedUrl,
			filename: target.filename
		}).toString()}` : buildDownloadEndpoint(target);
		const hasResumableSegments = rt.segments.length > 1 && rt.segmentBuffers.size > 0 && rt.totalBytes !== null && target.supportsRange;
		const resumeFrom = hasResumableSegments ? sumSegmentsDownloaded(rt.segments) : rt.received > 0 && target.supportsRange ? rt.received : 0;
		if (resumeFrom === 0) {
			rt.chunks = [];
			rt.received = 0;
			rt.segmentBuffers.clear();
			rt.segments = [];
			rt.totalBytes = target.totalBytes;
		}
		setItems((prev) => prev.map((item) => item.id === id ? {
			...item,
			status: "downloading",
			startedAt: item.startedAt ?? Date.now(),
			downloadedBytes: resumeFrom,
			segments: hasResumableSegments ? rt.segments.map((s) => ({ ...s })) : void 0,
			connections: desiredConns,
			errorMessage: null,
			speedBps: 0,
			etaSeconds: null
		} : item));
		const runSingleStream = async (startOffset) => {
			const headers = {};
			if (startOffset > 0) headers.Range = `bytes=${startOffset}-`;
			const response = await fetch(endpoint, {
				headers,
				signal: controller.signal
			});
			if (!response.ok && response.status !== 206) {
				let errMsg = tRef.current.errServerCode(response.status);
				try {
					const errJson = await response.json();
					if (errJson?.error) errMsg = errJson.error;
				} catch {}
				throw new Error(errMsg);
			}
			const isPartial = response.status === 206;
			if (!isPartial && startOffset > 0) {
				rt.chunks = [];
				rt.received = 0;
			}
			let totalBytes = target.totalBytes;
			const contentRange = response.headers.get("content-range");
			if (contentRange) {
				const match = contentRange.match(/\/(\d+)$/);
				if (match) totalBytes = Number.parseInt(match[1], 10);
			} else {
				const rawLen = response.headers.get("content-length");
				if (rawLen && /^\d+$/.test(rawLen)) {
					const parsedLen = Number.parseInt(rawLen, 10);
					totalBytes = isPartial ? rt.received + parsedLen : parsedLen;
				}
			}
			const supportsRange = isPartial || (response.headers.get("accept-ranges") || "").toLowerCase().includes("bytes") || Boolean(target.isSample);
			const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim() || target.mimeType;
			if (!response.body) throw new Error(tRef.current.errNoStreamBody);
			const reader = response.body.getReader();
			let lastUiTick = performance.now();
			let bytesSinceTick = 0;
			let smoothedBps = 0;
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;
				if (!value || value.byteLength === 0) continue;
				rt.chunks.push(new Uint8Array(value));
				rt.received += value.byteLength;
				bytesSinceTick += value.byteLength;
				const limit = settingsRef.current.speedLimitKBps;
				if (limit > 0) {
					const activeCount = itemsRef.current.filter((i) => i.status === "downloading").length;
					const delayMs = calculateThrottleDelayMs(value.byteLength, limit, activeCount);
					if (delayMs > 0) {
						await new Promise((resolve) => {
							const timer = window.setTimeout(resolve, delayMs);
							controller.signal.addEventListener("abort", () => {
								window.clearTimeout(timer);
								resolve();
							}, { once: true });
						});
						if (controller.signal.aborted) break;
					}
				}
				const now = performance.now();
				const elapsed = now - lastUiTick;
				if (elapsed >= 120) {
					const sampleBps = bytesSinceTick / elapsed * 1e3;
					smoothedBps = smoothSpeed(smoothedBps, sampleBps);
					const eta = calculateEtaSeconds(rt.received, totalBytes, smoothedBps);
					const currentReceived = rt.received;
					setItems((prev) => prev.map((item) => item.id === id && item.status === "downloading" ? {
						...item,
						downloadedBytes: currentReceived,
						totalBytes,
						supportsRange,
						mimeType,
						segments: void 0,
						connections: 1,
						speedBps: smoothedBps,
						etaSeconds: eta
					} : item));
					lastUiTick = now;
					bytesSinceTick = 0;
				}
			}
			if (controller.signal.aborted) return;
			const blob = new Blob(rt.chunks, { type: mimeType });
			rt.blob = blob;
			rt.chunks = [];
			rt.segmentBuffers.clear();
			rt.segments = [];
			rt.totalBytes = blob.size;
			rt.controller = null;
			setItems((prev) => prev.map((item) => item.id === id ? {
				...item,
				status: "completed",
				downloadedBytes: blob.size,
				totalBytes: blob.size,
				supportsRange,
				mimeType,
				segments: void 0,
				sha256: void 0,
				speedBps: 0,
				etaSeconds: null,
				completedAt: Date.now(),
				errorMessage: null,
				hasLocalBlob: true
			} : item));
			showToast(tRef.current.toastCompleted(target.filename), "success");
		};
		try {
			let canMultiConnect = false;
			let knownTotalBytes = rt.totalBytes ?? target.totalBytes;
			let knownMime = target.mimeType;
			if (hasResumableSegments && rt.totalBytes) {
				canMultiConnect = true;
				knownTotalBytes = rt.totalBytes;
			} else if (desiredConns > 1 && target.supportsRange) {
				if (knownTotalBytes && knownTotalBytes >= MIN_MULTICONN_BYTES) canMultiConnect = true;
				else {
					const headRes = await fetch(endpoint, {
						method: "HEAD",
						signal: controller.signal
					});
					if (headRes.ok) {
						const rawLen = headRes.headers.get("content-length");
						const parsedLen = rawLen && /^\d+$/.test(rawLen) ? Number.parseInt(rawLen, 10) : 0;
						const acceptsBytes = (headRes.headers.get("accept-ranges") || "").toLowerCase().includes("bytes");
						knownMime = headRes.headers.get("content-type")?.split(";")[0]?.trim() || knownMime;
						if (acceptsBytes && parsedLen >= MIN_MULTICONN_BYTES) {
							knownTotalBytes = parsedLen;
							canMultiConnect = true;
						}
					}
				}
			}
			if (!canMultiConnect || !knownTotalBytes) {
				await runSingleStream(hasResumableSegments ? 0 : resumeFrom);
				return;
			}
			if (!hasResumableSegments) {
				const fresh = createSegments(knownTotalBytes, desiredConns);
				if (fresh.length <= 1) {
					await runSingleStream(0);
					return;
				}
				rt.segments = fresh;
				rt.segmentBuffers.clear();
				for (const seg of fresh) rt.segmentBuffers.set(seg.index, []);
				rt.totalBytes = knownTotalBytes;
				rt.chunks = [];
				rt.received = 0;
			}
			const totalBytes = knownTotalBytes;
			let lastUiTick = performance.now();
			let bytesSinceTick = 0;
			let smoothedBps = 0;
			let rangeIgnoredFallback = false;
			const flushProgress = (force = false) => {
				const now = performance.now();
				const elapsed = now - lastUiTick;
				if (!force && elapsed < 110) return;
				const totalReceived = sumSegmentsDownloaded(rt.segments);
				rt.received = totalReceived;
				const sampleBps = elapsed > 0 ? bytesSinceTick / elapsed * 1e3 : smoothedBps;
				smoothedBps = smoothSpeed(smoothedBps, sampleBps);
				const eta = calculateEtaSeconds(totalReceived, totalBytes, smoothedBps);
				const snapshot = rt.segments.map((s) => ({ ...s }));
				setItems((prev) => prev.map((item) => item.id === id && item.status === "downloading" ? {
					...item,
					downloadedBytes: totalReceived,
					totalBytes,
					supportsRange: true,
					mimeType: knownMime,
					connections: snapshot.length,
					segments: snapshot,
					speedBps: smoothedBps,
					etaSeconds: eta
				} : item));
				lastUiTick = now;
				bytesSinceTick = 0;
			};
			flushProgress(true);
			const segAbort = new AbortController();
			const onParentAbort = () => segAbort.abort();
			controller.signal.addEventListener("abort", onParentAbort, { once: true });
			try {
				await Promise.all(rt.segments.map(async (seg) => {
					const segLen = getSegmentLength(seg);
					if (seg.status === "done" || seg.downloaded >= segLen) {
						seg.status = "done";
						return;
					}
					const startByte = seg.start + seg.downloaded;
					seg.status = "active";
					let buffers = rt.segmentBuffers.get(seg.index);
					if (!buffers) {
						buffers = [];
						rt.segmentBuffers.set(seg.index, buffers);
					}
					const res = await fetch(endpoint, {
						headers: { Range: `bytes=${startByte}-${seg.end}` },
						signal: segAbort.signal
					});
					if (res.status === 200) {
						rangeIgnoredFallback = true;
						segAbort.abort();
						return;
					}
					if (!res.ok && res.status !== 206) {
						seg.status = "error";
						throw new Error(tRef.current.errServerCode(res.status));
					}
					const ct = res.headers.get("content-type")?.split(";")[0]?.trim();
					if (ct) knownMime = ct;
					if (!res.body) {
						seg.status = "error";
						throw new Error(tRef.current.errNoStreamBody);
					}
					const reader = res.body.getReader();
					while (true) {
						const { done, value } = await reader.read();
						if (done) break;
						if (!value || value.byteLength === 0) continue;
						buffers.push(new Uint8Array(value));
						seg.downloaded += value.byteLength;
						bytesSinceTick += value.byteLength;
						const limit = settingsRef.current.speedLimitKBps;
						if (limit > 0) {
							const activeConns = Math.max(1, rt.segments.filter((s) => s.status === "active").length);
							const activeItems = Math.max(1, itemsRef.current.filter((i) => i.status === "downloading").length);
							const delayMs = calculateThrottleDelayMs(value.byteLength, limit, activeItems * activeConns);
							if (delayMs > 0) {
								await new Promise((resolve) => {
									const timer = window.setTimeout(resolve, delayMs);
									segAbort.signal.addEventListener("abort", () => {
										window.clearTimeout(timer);
										resolve();
									}, { once: true });
								});
								if (segAbort.signal.aborted) break;
							}
						}
						flushProgress(false);
					}
					if (!segAbort.signal.aborted) {
						seg.status = "done";
						flushProgress(true);
					}
				}));
			} finally {
				controller.signal.removeEventListener("abort", onParentAbort);
			}
			if (rangeIgnoredFallback && !controller.signal.aborted) {
				rt.segmentBuffers.clear();
				rt.segments = [];
				rt.chunks = [];
				rt.received = 0;
				await runSingleStream(0);
				return;
			}
			if (controller.signal.aborted) return;
			const orderedParts = [];
			for (const seg of rt.segments) {
				const parts = rt.segmentBuffers.get(seg.index);
				if (parts) for (const part of parts) orderedParts.push(part);
			}
			const blob = new Blob(orderedParts, { type: knownMime });
			const finishedSegments = rt.segments.map((s) => ({
				...s,
				status: "done"
			}));
			rt.blob = blob;
			rt.chunks = [];
			rt.segmentBuffers.clear();
			rt.segments = [];
			rt.totalBytes = blob.size;
			rt.received = blob.size;
			rt.controller = null;
			setItems((prev) => prev.map((item) => item.id === id ? {
				...item,
				status: "completed",
				downloadedBytes: blob.size,
				totalBytes: blob.size,
				supportsRange: true,
				mimeType: knownMime,
				segments: finishedSegments,
				sha256: void 0,
				speedBps: 0,
				etaSeconds: null,
				completedAt: Date.now(),
				errorMessage: null,
				hasLocalBlob: true
			} : item));
			showToast(tRef.current.toastCompleted(target.filename), "success");
		} catch (error) {
			if (controller.signal.aborted) {
				rt.controller = null;
				const totalSoFar = rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt.received;
				rt.received = totalSoFar;
				const pausedSegments = rt.segments.length > 0 ? rt.segments.map((s) => ({
					...s,
					status: s.status === "done" ? "done" : "pending"
				})) : void 0;
				setItems((prev) => prev.map((item) => item.id === id && item.status === "downloading" ? {
					...item,
					status: "paused",
					downloadedBytes: totalSoFar,
					segments: pausedSegments,
					speedBps: 0,
					etaSeconds: null
				} : item));
				return;
			}
			rt.controller = null;
			const message = error instanceof Error ? error.message : tRef.current.errUnknownDownload;
			const totalSoFar = rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt.received;
			const errSegments = rt.segments.length > 0 ? rt.segments.map((s) => ({ ...s })) : void 0;
			setItems((prev) => prev.map((item) => item.id === id ? {
				...item,
				status: "failed",
				downloadedBytes: totalSoFar,
				segments: errSegments,
				speedBps: 0,
				etaSeconds: null,
				errorMessage: message
			} : item));
			showToast(tRef.current.toastFailed(target.filename), "error");
		}
	}, [showToast]);
	import_react.useEffect(() => {
		if (!settings.autoStartQueue) return;
		const activeCount = items.filter((i) => i.status === "downloading").length;
		if (activeCount >= settings.maxConcurrent) return;
		const slots = settings.maxConcurrent - activeCount;
		const nextQueued = items.filter((i) => i.status === "queued" && !(i.torrentMeta && !i.torrentMeta.webSeedUrl)).slice(0, slots);
		for (const q of nextQueued) startDownload(q.id);
	}, [
		items,
		settings.autoStartQueue,
		settings.maxConcurrent,
		startDownload
	]);
	const handlePause = import_react.useCallback((id) => {
		const rt = transfersRef.current.get(id);
		if (rt?.controller) {
			rt.controller.abort();
			rt.controller = null;
		}
		const pausedBytes = rt && rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt?.received;
		const pausedSegments = rt && rt.segments.length > 0 ? rt.segments.map((s) => ({
			...s,
			status: s.status === "done" ? "done" : "pending"
		})) : void 0;
		setItems((prev) => prev.map((item) => item.id === id ? {
			...item,
			status: "paused",
			downloadedBytes: pausedBytes ?? item.downloadedBytes,
			segments: pausedSegments ?? item.segments,
			speedBps: 0,
			etaSeconds: null
		} : item));
	}, []);
	import_react.useEffect(() => {
		const tick = () => {
			const now = /* @__PURE__ */ new Date();
			const action = evaluateScheduleTrigger(settingsRef.current.schedule, now);
			if (!action) return;
			const key = `${now.toISOString().slice(0, 10)} ${formatTimeHHMM(now)}:${action}`;
			if (lastScheduleKeyRef.current === key) return;
			lastScheduleKeyRef.current = key;
			if (action === "start") {
				const candidates = itemsRef.current.filter((i) => (i.status === "queued" || i.status === "paused") && !(i.torrentMeta && !i.torrentMeta.webSeedUrl));
				if (candidates.length > 0) {
					for (const item of candidates.slice(0, settingsRef.current.maxConcurrent)) startDownload(item.id);
					showToast(tRef.current.schedulerStartedToast, "info");
				}
			} else {
				const actives = itemsRef.current.filter((i) => i.status === "downloading");
				if (actives.length > 0) {
					for (const item of actives) handlePause(item.id);
					showToast(tRef.current.schedulerStoppedToast, "info");
				}
			}
		};
		const timer = window.setInterval(tick, 2e4);
		return () => window.clearInterval(timer);
	}, [
		startDownload,
		handlePause,
		showToast
	]);
	const handleResume = import_react.useCallback((id) => {
		startDownload(id);
	}, [startDownload]);
	const handleRetry = import_react.useCallback((id) => {
		const rt = transfersRef.current.get(id);
		if (rt) {
			rt.chunks = [];
			rt.received = 0;
			rt.segmentBuffers.clear();
			rt.segments = [];
			rt.blob = null;
		}
		setItems((prev) => prev.map((item) => item.id === id ? {
			...item,
			status: "paused",
			downloadedBytes: 0,
			segments: void 0,
			sha256: void 0,
			errorMessage: null,
			speedBps: 0,
			etaSeconds: null
		} : item));
		window.setTimeout(() => {
			startDownload(id);
		}, 20);
	}, [startDownload]);
	const handleSaveFile = import_react.useCallback(async (item) => {
		const rt = transfersRef.current.get(item.id);
		if (rt?.blob) {
			triggerBrowserSave(rt.blob, item.filename);
			showToast(tRef.current.toastSaved(item.filename), "success");
			return;
		}
		try {
			showToast(tRef.current.toastPreparingSave(item.filename), "info");
			const res = await fetch(buildDownloadEndpoint(item));
			if (!res.ok) throw new Error(tRef.current.errServerCode(res.status));
			const blob = await res.blob();
			const runtime = getRuntime(item.id);
			runtime.blob = blob;
			triggerBrowserSave(blob, item.filename);
			setItems((prev) => prev.map((x) => x.id === item.id ? {
				...x,
				hasLocalBlob: true
			} : x));
			showToast(tRef.current.toastSaved(item.filename), "success");
		} catch {
			showToast(tRef.current.toastSaveFailed(item.filename), "error");
		}
	}, [showToast]);
	const handleDelete = import_react.useCallback((id) => {
		const rt = transfersRef.current.get(id);
		if (rt) {
			rt.controller?.abort();
			transfersRef.current.delete(id);
		}
		setItems((prev) => prev.filter((item) => item.id !== id));
		setSelectedIds((prev) => {
			const next = new Set(prev);
			next.delete(id);
			return next;
		});
		setInspectId((curr) => curr === id ? null : curr);
	}, []);
	const handleChangeQuality = import_react.useCallback((id, nextQuality) => {
		const rt = transfersRef.current.get(id);
		if (rt) {
			rt.controller?.abort();
			rt.chunks = [];
			rt.received = 0;
			rt.segmentBuffers.clear();
			rt.segments = [];
			rt.blob = null;
		}
		const meta = getVideoQualityMeta(nextQuality);
		let updatedName = "";
		setItems((prev) => prev.map((item) => {
			if (item.id !== id) return item;
			updatedName = applyQualityToFilename(item.filename, nextQuality);
			const nextUrl = item.isSample ? updateUrlQuality(item.url, nextQuality) : item.url;
			const nextTotal = item.baseSizeBytes !== void 0 && item.baseSizeBytes !== null ? estimateVideoSizeForQuality(item.baseSizeBytes, nextQuality) : item.totalBytes;
			return {
				...item,
				filename: updatedName,
				url: nextUrl,
				mimeType: meta.mimeType,
				videoQuality: nextQuality,
				totalBytes: nextTotal,
				downloadedBytes: 0,
				segments: void 0,
				sha256: void 0,
				speedBps: 0,
				etaSeconds: null,
				errorMessage: null,
				hasLocalBlob: false,
				status: item.status === "failed" ? "paused" : item.status
			};
		}));
		showToast(tRef.current.toastQualityChanged(tRef.current.qualityLabels[nextQuality].shortLabel), "info");
	}, [showToast]);
	const handleVerifySha256 = import_react.useCallback(async (id) => {
		const rt = transfersRef.current.get(id);
		if (!rt?.blob) return null;
		try {
			const hex = await computeSha256Hex(rt.blob);
			setItems((prev) => prev.map((item) => item.id === id ? {
				...item,
				sha256: hex
			} : item));
			return hex;
		} catch {
			return null;
		}
	}, []);
	const handleToggleTorrentFile = import_react.useCallback((id, fileIndex) => {
		setItems((prev) => prev.map((item) => {
			if (item.id !== id || !item.torrentMeta) return item;
			const files = item.torrentMeta.files.map((f, idx) => idx === fileIndex ? {
				...f,
				selected: !f.selected
			} : f);
			return {
				...item,
				totalBytes: sumSelectedTorrentBytes(files) || item.torrentMeta.totalBytes,
				torrentMeta: {
					...item.torrentMeta,
					files
				}
			};
		}));
	}, []);
	const handleAddSingle = import_react.useCallback((payload) => {
		const newId = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		const item = {
			id: newId,
			url: payload.url,
			isSample: payload.isSample,
			filename: sanitizeFilename(payload.filename),
			category: payload.category,
			mimeType: payload.mimeType,
			status: payload.startImmediately ? "queued" : "paused",
			totalBytes: payload.totalBytes,
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: payload.supportsRange,
			connections: payload.connections ?? settingsRef.current.connectionsPerDownload,
			createdAt: Date.now(),
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			videoQuality: payload.videoQuality,
			baseSizeBytes: payload.baseSizeBytes
		};
		setItems((prev) => [item, ...prev]);
		showToast(tRef.current.toastAdded(item.filename), "info");
		if (payload.startImmediately) window.setTimeout(() => void startDownload(newId), 30);
	}, [showToast, startDownload]);
	const handleAddTorrent = import_react.useCallback((meta) => {
		const newId = `tor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const selectedBytes = sumSelectedTorrentBytes(meta.files);
		const item = {
			id: newId,
			url: meta.magnetUri ?? `urn:btih:${meta.infoHash}`,
			filename: sanitizeFilename(meta.name),
			category: "archive",
			mimeType: "application/x-bittorrent",
			status: "paused",
			totalBytes: selectedBytes || meta.totalBytes || null,
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: Boolean(meta.webSeedUrl),
			connections: settingsRef.current.connectionsPerDownload,
			createdAt: Date.now(),
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			torrentMeta: meta
		};
		setItems((prev) => [item, ...prev]);
		showToast(tRef.current.torrentQueuedToast(item.filename), "success");
	}, [showToast]);
	const handleAddBatch = import_react.useCallback((urls, startImmediately) => {
		const now = Date.now();
		const newItems = urls.map((url, idx) => {
			const filename = extractFilenameFromUrl(url);
			return {
				id: `dl-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
				url,
				isSample: url.startsWith("/api/sample/"),
				filename,
				category: inferCategory(filename),
				mimeType: "application/octet-stream",
				status: startImmediately ? "queued" : "paused",
				totalBytes: null,
				downloadedBytes: 0,
				speedBps: 0,
				etaSeconds: null,
				supportsRange: url.startsWith("/api/sample/"),
				connections: settingsRef.current.connectionsPerDownload,
				createdAt: now + (urls.length - idx),
				startedAt: null,
				completedAt: null,
				errorMessage: null
			};
		});
		setItems((prev) => [...newItems, ...prev]);
		showToast(tRef.current.toastBatchAdded(newItems.length), "success");
	}, [showToast]);
	const handleQuickAddSubmit = (e) => {
		e.preventDefault();
		const trimmed = quickUrl.trim();
		if (trimmed.toLowerCase().startsWith("magnet:?")) {
			setQuickUrlError(null);
			setAddModalInitialUrl(trimmed);
			setAddModalTab("torrent");
			setAddModalOpen(true);
			setQuickUrl("");
			return;
		}
		const check = isValidDownloadUrl(trimmed, settings.language);
		if (!check.ok || !check.normalized) {
			setQuickUrlError(check.error || t.errInvalidLink);
			return;
		}
		setQuickUrlError(null);
		const filename = extractFilenameFromUrl(check.normalized);
		const isSample = check.normalized.startsWith("/api/sample/");
		handleAddSingle({
			url: check.normalized,
			filename,
			category: inferCategory(filename),
			mimeType: "application/octet-stream",
			totalBytes: null,
			supportsRange: isSample,
			startImmediately: true,
			isSample
		});
		setQuickUrl("");
	};
	const handleQuickTestDownload = () => {
		const sample = samples.find((s) => s.id === "architecture-video") || samples.find((s) => s.category === "video") || samples[0];
		const quality = settings.defaultVideoQuality;
		const qualityMeta = getVideoQualityMeta(quality);
		const isVideo = !sample || sample.category === "video";
		const baseSize = sample ? sample.sizeBytes : Math.round(3355443.2);
		const targetUrl = sample ? isVideo ? updateUrlQuality(sample.url, quality) : sample.url : `/api/sample/architecture-video?quality=${quality}`;
		const targetName = sample ? isVideo ? applyQualityToFilename(sample.filename, quality) : sample.filename : `persian-architecture-${quality}.${qualityMeta.extension}`;
		const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const newItem = {
			id,
			url: targetUrl,
			isSample: true,
			filename: targetName,
			category: sample ? sample.category : "video",
			mimeType: isVideo ? qualityMeta.mimeType : sample?.mimeType || "application/octet-stream",
			status: "paused",
			totalBytes: isVideo ? estimateVideoSizeForQuality(baseSize, quality) : baseSize,
			downloadedBytes: 0,
			speedBps: 0,
			etaSeconds: null,
			supportsRange: true,
			createdAt: Date.now(),
			startedAt: null,
			completedAt: null,
			errorMessage: null,
			videoQuality: isVideo ? quality : void 0,
			baseSizeBytes: isVideo ? baseSize : void 0
		};
		setItems((prev) => [newItem, ...prev]);
		window.setTimeout(() => void startDownload(id), 30);
	};
	const stats = import_react.useMemo(() => computeDownloadStats(items), [items]);
	const visibleItems = import_react.useMemo(() => filterDownloads(items, {
		statusFilter,
		categoryFilter,
		searchQuery,
		sortField,
		sortDirection
	}), [
		items,
		statusFilter,
		categoryFilter,
		searchQuery,
		sortField,
		sortDirection
	]);
	const inspectedItem = import_react.useMemo(() => inspectId ? items.find((i) => i.id === inspectId) ?? null : null, [inspectId, items]);
	const allVisibleSelected = visibleItems.length > 0 && visibleItems.every((i) => selectedIds.has(i.id));
	const toggleSelectAllVisible = () => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (allVisibleSelected) for (const item of visibleItems) next.delete(item.id);
			else for (const item of visibleItems) next.add(item.id);
			return next;
		});
	};
	const toggleSelectOne = (id) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};
	const handleToggleAllActive = () => {
		if (stats.active > 0) {
			for (const item of items) if (item.status === "downloading") handlePause(item.id);
			showToast(tRef.current.toastAllPaused, "info");
		} else {
			const candidates = items.filter((i) => (i.status === "paused" || i.status === "queued") && !(i.torrentMeta && !i.torrentMeta.webSeedUrl));
			if (candidates.length === 0) return;
			for (const item of candidates.slice(0, settings.maxConcurrent)) startDownload(item.id);
		}
	};
	const handleBulkPause = () => {
		for (const id of selectedIds) {
			const item = items.find((i) => i.id === id);
			if (item && item.status === "downloading") handlePause(id);
		}
		setSelectedIds(/* @__PURE__ */ new Set());
	};
	const handleBulkResume = () => {
		for (const id of selectedIds) {
			const item = items.find((i) => i.id === id);
			if (item && !(item.torrentMeta && !item.torrentMeta.webSeedUrl) && (item.status === "paused" || item.status === "queued" || item.status === "failed")) startDownload(id);
		}
		setSelectedIds(/* @__PURE__ */ new Set());
	};
	const handleBulkDelete = () => {
		for (const id of selectedIds) {
			const rt = transfersRef.current.get(id);
			if (rt) {
				rt.controller?.abort();
				transfersRef.current.delete(id);
			}
		}
		setItems((prev) => prev.filter((item) => !selectedIds.has(item.id)));
		if (inspectId && selectedIds.has(inspectId)) setInspectId(null);
		setSelectedIds(/* @__PURE__ */ new Set());
		showToast(tRef.current.toastSelectedDeleted, "info");
	};
	const handleClearCompleted = () => {
		setItems((prev) => {
			for (const item of prev) if (item.status === "completed") transfersRef.current.delete(item.id);
			return prev.filter((item) => item.status !== "completed");
		});
		showToast(tRef.current.toastCompletedCleared, "info");
	};
	const handleSortClick = (field) => {
		if (sortField === field) setSortDirection((prev) => prev === "asc" ? "desc" : "asc");
		else {
			setSortField(field);
			setSortDirection(field === "filename" ? "asc" : "desc");
		}
	};
	const renderSortIcon = (field) => {
		if (sortField !== field) return null;
		return sortDirection === "asc" ? /* @__PURE__ */ import_jsx_runtime.jsx(ArrowUp, {
			className: "w-3 h-3 text-teal-700 dark:text-teal-400",
			"aria-hidden": "true"
		}) : /* @__PURE__ */ import_jsx_runtime.jsx(ArrowDown, {
			className: "w-3 h-3 text-teal-700 dark:text-teal-400",
			"aria-hidden": "true"
		});
	};
	const currentViewTitle = categoryFilter !== "all" ? t.categoryLabels[categoryFilter] : statusFilter === "all" ? t.allDownloadsLabel : t.statusLabels[statusFilter];
	const hasResumableOrActive = stats.active > 0 || stats.paused > 0 || stats.queued > 0;
	return /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
		className: "min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100",
		children: [
			/* @__PURE__ */ import_jsx_runtime.jsx(Sidebar, {
				stats,
				activeTab,
				statusFilter,
				categoryFilter,
				language: settings.language,
				t,
				theme: settings.theme,
				scheduleEnabled: settings.schedule.enabled,
				mobileOpen: mobileMenuOpen,
				onCloseMobile: () => setMobileMenuOpen(false),
				onSelectTab: setActiveTab,
				onSelectStatus: setStatusFilter,
				onSelectCategory: setCategoryFilter,
				onOpenAddModal: () => {
					setAddModalInitialUrl("");
					setAddModalTab("single");
					setAddModalOpen(true);
				},
				onOpenTranslator: () => {
					setTranslatorInitial({ mode: "media" });
					setTranslatorOpen(true);
				},
				onOpenScheduler: () => setSchedulerOpen(true),
				onOpenSettings: () => setSettingsOpen(true),
				onChangeLanguage: handleChangeLanguage,
				onToggleTheme: () => setSettings((prev) => ({
					...prev,
					theme: prev.theme === "dark" ? "light" : "dark"
				}))
			}),
			/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
				className: "flex-1 min-w-0 flex flex-col",
				children: [/* @__PURE__ */ import_jsx_runtime.jsxs("header", {
					className: "h-16 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-3 min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							"aria-label": t.openMenu,
							onClick: () => setMobileMenuOpen(true),
							className: "lg:hidden p-2 -ms-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer",
							children: /* @__PURE__ */ import_jsx_runtime.jsx(Menu, { className: "w-5 h-5" })
						}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "flex items-baseline gap-2.5 min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h1", {
								className: "text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap",
								children: activeTab === "browser" ? t.browserTitle : currentViewTitle
							}), activeTab === "downloads" && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
								className: "hidden sm:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0",
								children: t.itemsCount(visibleItems.length)
							})]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2.5 shrink-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							role: "tablist",
							"aria-label": t.appName,
							className: "flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": activeTab === "downloads",
								onClick: () => setActiveTab("downloads"),
								className: `flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${activeTab === "downloads" ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"}`,
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsx(Download, {
										className: "w-3.5 h-3.5 shrink-0",
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.tabDownloads }),
									stats.active > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
										dir: "ltr",
										className: "ms-0.5 px-1.5 py-0.2 rounded-full bg-teal-600 text-white text-[10px] font-mono tabular-nums",
										children: stats.active
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
								type: "button",
								role: "tab",
								"aria-selected": activeTab === "browser",
								onClick: () => setActiveTab("browser"),
								className: `flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${activeTab === "browser" ? "bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"}`,
								children: [/* @__PURE__ */ import_jsx_runtime.jsx(Globe, {
									className: "w-3.5 h-3.5 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.tabBrowser })]
							})]
						}), activeTab === "downloads" && /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "relative hidden xl:block w-56",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
								className: "w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "search",
								value: searchQuery,
								onChange: (e) => setSearchQuery(e.target.value),
								placeholder: t.searchPlaceholder,
								"aria-label": t.searchAriaLabel,
								className: "w-full ps-9 pe-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
							})]
						}), hasResumableOrActive && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
							type: "button",
							onClick: handleToggleAllActive,
							className: "hidden sm:flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0",
							children: stats.active > 0 ? /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Pause, {
								className: "w-3.5 h-3.5 text-amber-600 dark:text-amber-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.pauseAll })] }) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, {
								className: "w-3.5 h-3.5 text-teal-700 dark:text-teal-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.startAll })] })
						})] })]
					})]
				}), /* @__PURE__ */ import_jsx_runtime.jsx("main", {
					className: "flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-5",
					children: activeTab === "browser" ? /* @__PURE__ */ import_jsx_runtime.jsx(BrowserView, {
						language: settings.language,
						direction,
						defaultVideoQuality: settings.defaultVideoQuality,
						t,
						playerOverrideCues,
						playerOverrideVttUrl,
						onOpenTranslator: (initial) => {
							setTranslatorInitial(initial ?? { mode: "media" });
							setTranslatorOpen(true);
						},
						onQueueResource: handleAddSingle,
						onNotify: showToast
					}) : /* @__PURE__ */ import_jsx_runtime.jsxs(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "relative xl:hidden",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx(Search, {
								className: "w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none",
								"aria-hidden": "true"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
								type: "search",
								value: searchQuery,
								onChange: (e) => setSearchQuery(e.target.value),
								placeholder: t.searchPlaceholderMobile,
								"aria-label": t.searchAriaLabel,
								className: "w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							"aria-label": t.summaryAria,
							className: "rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-5",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-xs text-slate-500 dark:text-slate-400",
										children: t.liveSpeed
									}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										dir: "ltr",
										className: `mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 ${direction === "rtl" ? "text-right" : "text-left"}`,
										children: formatSpeed(stats.totalSpeedBps)
									})] }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-slate-500 dark:text-slate-400",
											children: t.activeDownloads
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100",
											children: stats.active
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-slate-500 dark:text-slate-400",
											children: t.totalDownloaded
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											dir: "ltr",
											className: `mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 ${direction === "rtl" ? "text-right" : "text-left"}`,
											children: formatBytes(stats.totalDownloadedBytes, 1, settings.language)
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "text-xs text-slate-500 dark:text-slate-400",
											children: t.speedLimit
										}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100",
											children: settings.speedLimitKBps > 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("span", {
												dir: "ltr",
												className: "inline-block font-mono tabular-nums",
												children: `${settings.speedLimitKBps} KB/s`
											}) : /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.unlimited })
										})]
									})
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
								className: "lg:border-s lg:border-slate-100 dark:lg:border-slate-800 lg:ps-5",
								children: /* @__PURE__ */ import_jsx_runtime.jsx(SpeedSparkline, {
									samples: speedHistory,
									t
								})
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							"aria-label": t.quickAddAria,
							className: "rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("form", {
								onSubmit: handleQuickAddSubmit,
								className: "flex flex-col sm:flex-row gap-2.5",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "relative flex-1 min-w-0",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx(Link2, {
										className: "w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none",
										"aria-hidden": "true"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										type: "text",
										dir: quickUrl.trim() ? "ltr" : direction,
										value: quickUrl,
										onChange: (e) => {
											setQuickUrl(e.target.value);
											if (quickUrlError) setQuickUrlError(null);
										},
										placeholder: t.quickUrlPlaceholder,
										"aria-label": t.quickUrlAria,
										className: `w-full ps-9 pe-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 ${quickUrl.trim() ? "font-mono text-left" : "text-start"}`
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "submit",
											className: "flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, {
												className: "w-4 h-4",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.addLink })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => {
												setAddModalTab("batch");
												setAddModalOpen(true);
											},
											className: "flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(ListPlus, {
												className: "w-4 h-4",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.batch })]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: handleQuickTestDownload,
											className: "flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(CirclePlay, {
												className: "w-3.5 h-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.quickTest })]
										})
									]
								})]
							}), quickUrlError && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								role: "alert",
								className: "mt-2 px-1 text-xs text-rose-600 dark:text-rose-400",
								children: quickUrlError
							})]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsxs("section", {
							"aria-label": t.downloadListAria,
							className: "rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden",
							children: [
								selectedIds.size > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "px-4 py-2.5 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
										className: "text-xs font-semibold text-teal-900 dark:text-teal-200 tabular-nums",
										children: t.selectedCount(selectedIds.size)
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: handleBulkResume,
												className: "px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100/60 cursor-pointer",
												children: t.resumeSelected
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: handleBulkPause,
												className: "px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
												children: t.pause
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: handleBulkDelete,
												className: "px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer flex items-center gap-1",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, {
													className: "w-3.5 h-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.delete })]
											})
										]
									})]
								}),
								visibleItems.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "hidden md:grid grid-cols-[32px_minmax(0,1fr)_122px_175px_100px_128px] gap-4 items-center px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "flex items-center justify-center",
											children: /* @__PURE__ */ import_jsx_runtime.jsx("input", {
												type: "checkbox",
												checked: allVisibleSelected,
												onChange: toggleSelectAllVisible,
												"aria-label": t.selectAllVisible,
												className: "w-4 h-4 rounded accent-teal-700 cursor-pointer"
											})
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => handleSortClick("filename"),
											className: "flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.colFilename }), renderSortIcon("filename")]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => handleSortClick("totalBytes"),
											className: "flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.colSize }), renderSortIcon("totalBytes")]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => handleSortClick("progress"),
											className: "flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.colProgress }), renderSortIcon("progress")]
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", { children: t.colSpeedEta }),
										/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-end pe-1",
											children: t.colActions
										})
									]
								}),
								visibleItems.length > 0 ? /* @__PURE__ */ import_jsx_runtime.jsx("div", { children: visibleItems.map((item) => /* @__PURE__ */ import_jsx_runtime.jsx(DownloadRow, {
									item,
									selected: selectedIds.has(item.id),
									language: settings.language,
									t,
									onToggleSelect: toggleSelectOne,
									onPause: handlePause,
									onResume: handleResume,
									onRetry: handleRetry,
									onSaveFile: (it) => void handleSaveFile(it),
									onInspect: setInspectId,
									onDelete: handleDelete,
									onChangeQuality: handleChangeQuality
								}, item.id)) }) : /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "px-6 py-16 text-center flex flex-col items-center",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(FolderOpen, {
												className: "w-6 h-6",
												"aria-hidden": "true"
											})
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("h3", {
											className: "text-sm font-bold text-slate-900 dark:text-slate-100",
											children: searchQuery || statusFilter !== "all" || categoryFilter !== "all" ? t.emptyFilteredTitle : t.emptyDefaultTitle
										}),
										/* @__PURE__ */ import_jsx_runtime.jsx("p", {
											className: "mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed",
											children: searchQuery || statusFilter !== "all" || categoryFilter !== "all" ? t.emptyFilteredDesc : t.emptyDefaultDesc
										}),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "mt-5 flex flex-wrap items-center justify-center gap-2.5",
											children: [
												(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && /* @__PURE__ */ import_jsx_runtime.jsx("button", {
													type: "button",
													onClick: () => {
														setSearchQuery("");
														setStatusFilter("all");
														setCategoryFilter("all");
													},
													className: "px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer",
													children: t.clearFilters
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("button", {
													type: "button",
													onClick: () => {
														setAddModalTab("single");
														setAddModalOpen(true);
													},
													className: "px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer",
													children: t.newDownload
												}),
												/* @__PURE__ */ import_jsx_runtime.jsx("button", {
													type: "button",
													onClick: handleQuickTestDownload,
													className: "px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer",
													children: t.testWithSample
												})
											]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ import_jsx_runtime.jsx("p", {
							className: "text-[11px] text-slate-400 dark:text-slate-500 text-center pb-2",
							children: t.scopeNote
						})
					] })
				})]
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(AddDownloadModal, {
				open: addModalOpen,
				initialTab: addModalTab,
				initialUrl: addModalInitialUrl,
				defaultVideoQuality: settings.defaultVideoQuality,
				defaultConnections: settings.connectionsPerDownload,
				language: settings.language,
				t,
				samples,
				onClose: () => {
					setAddModalOpen(false);
					setAddModalInitialUrl("");
				},
				onAddSingle: handleAddSingle,
				onAutoTranslateVideo: ({ mediaUrl, subtitleUrl, filename, format, startImmediately }) => {
					const plan = resolveAutoTranslateRequest({
						mediaUrl,
						subtitleUrl,
						filename,
						isSample: false,
						style: "faithful"
					});
					if (plan.action !== "translate_subtitle" && plan.action !== "translate_media") return;
					showToast(tRef.current.autoTranslatingToast(filename), "info");
					executeAutoTranslate(plan).then((outcome) => {
						if (outcome.ok) {
							const dl = getTranslatedDownloadUrl(outcome.data, format);
							handleAddSingle({
								url: dl.url,
								filename: dl.filename,
								category: "document",
								mimeType: dl.mimeType,
								totalBytes: null,
								supportsRange: true,
								startImmediately,
								isSample: true,
								connections: 1
							});
							showToast(tRef.current.autoTranslatedToast(filename, outcome.data.sourceLanguage), "success");
						} else if (outcome.error !== "Cancelled") showToast(tRef.current.autoTranslateFailedToast(outcome.error), "error");
					});
				},
				onAddBatch: handleAddBatch,
				onAddTorrent: handleAddTorrent
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(DetailsDrawer, {
				item: inspectedItem,
				language: settings.language,
				t,
				onClose: () => setInspectId(null),
				onPause: handlePause,
				onResume: handleResume,
				onRetry: handleRetry,
				onSaveFile: (it) => void handleSaveFile(it),
				onDelete: handleDelete,
				onChangeQuality: handleChangeQuality,
				onVerifySha256: handleVerifySha256,
				onToggleTorrentFile: handleToggleTorrentFile
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(SettingsModal, {
				open: settingsOpen,
				settings,
				completedCount: stats.completed,
				t,
				onClose: () => setSettingsOpen(false),
				onSave: (next) => {
					setSettings(next);
					showToast(getTranslations(next.language).toastSettingsSaved, "success");
				},
				onClearCompleted: handleClearCompleted
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(SchedulerModal, {
				open: schedulerOpen,
				schedule: settings.schedule,
				t,
				onClose: () => setSchedulerOpen(false),
				onSave: (nextSchedule) => {
					setSettings((prev) => ({
						...prev,
						schedule: nextSchedule
					}));
					lastScheduleKeyRef.current = "";
					showToast(tRef.current.schedulerSavedToast, "success");
				}
			}),
			/* @__PURE__ */ import_jsx_runtime.jsx(SubtitleTranslatorModal, {
				open: translatorOpen,
				initial: translatorInitial,
				language: settings.language,
				t,
				onClose: () => setTranslatorOpen(false),
				onQueueTranslatedSubtitle: ({ url, filename, content, format }) => {
					handleAddSingle({
						url,
						filename,
						category: "document",
						mimeType: format === "vtt" ? "text/vtt" : "application/x-subrip",
						totalBytes: new TextEncoder().encode(content).byteLength,
						supportsRange: true,
						startImmediately: true,
						isSample: true
					});
					showToast(t.translatorQueuedToast(filename), "success");
				},
				onApplyToPlayer: ({ cues, vttUrl }) => {
					setPlayerOverrideCues(cues);
					setPlayerOverrideVttUrl(vttUrl);
					showToast(t.playerCcOn, "success");
				}
			}),
			toast && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
				role: "status",
				"aria-live": "polite",
				className: `fixed bottom-5 end-5 z-50 px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium border transition-opacity ${toast.tone === "success" ? "bg-emerald-900 text-emerald-50 border-emerald-700" : toast.tone === "error" ? "bg-rose-900 text-rose-50 border-rose-700" : "bg-slate-900 text-white border-slate-700 dark:bg-slate-800"}`,
				children: toast.message
			})
		]
	});
}
// src/main.tsx
import_client.createRoot(document.getElementById("root")).render(/* @__PURE__ */ import_jsx_runtime.jsx(App, {}));
