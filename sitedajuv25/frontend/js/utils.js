// ============================================
// ARQUIVO: utils.js - Utilitarios e Componentes de UI
// ============================================

var ToastManager = function () {
  this.container = null;
  this.init();
};

ToastManager.prototype.init = function () {
  if (!this.container) {
    this.container = document.createElement("div");
    this.container.className = "toast-container";
    document.body.appendChild(this.container);
  }
};

ToastManager.prototype.show = function (message, type, duration) {
  type = type || "info";
  duration = duration || 3000;

  var self = this;
  var toastEl = document.createElement("div");
  toastEl.className = "toast " + type;

  var icon = this.getIcon(type);
  toastEl.innerHTML =
    '<span style="font-size: 20px;">' +
    icon +
    '</span><span style="flex: 1;">' +
    this.escapeHtml(message) +
    "</span>";

  this.container.appendChild(toastEl);

  setTimeout(function () {
    toastEl.style.animation = "slideIn 0.3s ease reverse";
    setTimeout(function () {
      toastEl.remove();
    }, 300);
  }, duration);
};

ToastManager.prototype.getIcon = function (type) {
  var icons = { success: "OK", error: "X", warning: "!", info: "i" };
  return icons[type] || icons.info;
};

ToastManager.prototype.escapeHtml = function (text) {
  var div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
};

ToastManager.prototype.success = function (message, duration) {
  this.show(message, "success", duration);
};
ToastManager.prototype.error = function (message, duration) {
  this.show(message, "error", duration);
};
ToastManager.prototype.warning = function (message, duration) {
  this.show(message, "warning", duration);
};
ToastManager.prototype.info = function (message, duration) {
  this.show(message, "info", duration);
};

var DOM = {
  clear: function (selector) {
    var el =
      typeof selector === "string"
        ? document.querySelector(selector)
        : selector;
    if (el) el.innerHTML = "";
  },

  create: function (tag, attributes, children) {
    attributes = attributes || {};
    children = children || [];
    var el = document.createElement(tag);

    for (var key in attributes) {
      var value = attributes[key];
      if (key === "className") {
        el.className = value;
      } else if (key === "style" && typeof value === "object") {
        for (var prop in value) {
          el.style[prop] = value[prop];
        }
      } else {
        el.setAttribute(key, value);
      }
    }

    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (typeof child === "string") {
        el.appendChild(document.createTextNode(child));
      } else if (child instanceof Node) {
        el.appendChild(child);
      }
    }

    return el;
  },

  escape: function (text) {
    if (text === null || text === undefined) return "";
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  },

  createTitle: function (text) {
    return this.create("h3", {}, [text]);
  },
};

var MenuManager = function () {
  this.hamburger = null;
  this.menu = null;
  this.backdrop = null;
};

MenuManager.prototype.init = function () {
  this.hamburger = document.getElementById("hamburger");
  this.menu = document.getElementById("menu");
  this.backdrop = document.getElementById("menu-backdrop");

  var self = this;
  if (this.hamburger) {
    this.hamburger.onclick = function () {
      self.toggle();
    };
  }

  if (this.backdrop) {
    this.backdrop.onclick = function () {
      self.close();
    };
  }
};

MenuManager.prototype.toggle = function () {
  var isOpen = this.menu.classList.contains("open");
  if (isOpen) {
    this.close();
  } else {
    this.open();
  }
};

MenuManager.prototype.open = function () {
  this.menu.classList.add("open");
  this.backdrop.classList.add("open");
  this.hamburger.setAttribute("aria-expanded", "true");
};

MenuManager.prototype.close = function () {
  this.menu.classList.remove("open");
  this.backdrop.classList.remove("open");
  this.hamburger.setAttribute("aria-expanded", "false");
};

MenuManager.prototype.setActive = function (buttonId) {
  var buttons = this.menu.querySelectorAll("button");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.remove("is-active");
  }

  var button = document.getElementById(buttonId);
  if (button) {
    button.classList.add("is-active");
  }

  if (window.innerWidth <= 880) {
    this.close();
  }
};

MenuManager.prototype.setupNavigation = function (routes) {
  var self = this;
  for (var buttonId in routes) {
    (function (id, handler) {
      var button = document.getElementById(id);
      if (button) {
        button.addEventListener("click", function () {
          self.setActive(id);
          if (handler) handler();
        });
      }
    })(buttonId, routes[buttonId]);
  }
};

var Validators = {
  required: function (value, fieldName) {
    fieldName = fieldName || "Campo";
    if (!value || value.toString().trim() === "") {
      throw new Error(fieldName + " e obrigatorio");
    }
    return true;
  },

  number: function (value, fieldName) {
    fieldName = fieldName || "Campo";
    if (isNaN(value)) {
      throw new Error(fieldName + " deve ser um numero");
    }
    return true;
  },

  range: function (value, min, max, fieldName) {
    fieldName = fieldName || "Campo";
    this.number(value, fieldName);
    var num = Number(value);
    if (num < min || num > max) {
      throw new Error(fieldName + " deve estar entre " + min + " e " + max);
    }
    return true;
  },
};

var Formatters = {
  date: function (timestamp) {
    if (!timestamp) return "-";
    return new Date(timestamp).toLocaleString("pt-BR");
  },

  dateShort: function (timestamp) {
    if (!timestamp) return "-";
    return new Date(timestamp).toLocaleDateString("pt-BR");
  },

  number: function (num, decimals) {
    decimals = decimals || 0;
    return Number(num || 0).toFixed(decimals);
  },

  truncate: function (text, maxLength) {
    maxLength = maxLength || 50;
    if (!text) return "";
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  },
};

var Loading = {
  show: function (button) {
    if (button) {
      button.disabled = true;
      button.dataset.originalText = button.textContent;
      button.textContent = "Carregando... ";
    }
  },

  hide: function (button) {
    if (button && button.dataset.originalText) {
      button.disabled = false;
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  },
};

var Confirm = {
  ask: function (message, title) {
    title = title || "Confirmacao";
    return new Promise(function (resolve) {
      var result = confirm(title + "\n\n" + message);
      resolve(result);
    });
  },

  delete: function (itemName) {
    return this.ask(
      'Tem certeza que deseja excluir "' +
        itemName +
        '"?\n\nEsta acao nao pode ser desfeita. ',
      "Confirmar Exclusao"
    );
  },
};

window.toast = new ToastManager();
window.menuManager = new MenuManager();
window.DOM = DOM;
window.Validators = Validators;
window.Formatters = Formatters;
window.Loading = Loading;
window.Confirm = Confirm;