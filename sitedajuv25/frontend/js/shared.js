// ============================================
// ARQUIVO: shared.js - Modulos Compartilhados
// Integrado com API
// ============================================

var TabelaDano = {
  render: function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    section.appendChild(
      DOM.createTitle("Tabela Oficial de Referencia de Dano")
    );

    var html =
      '<div style="overflow-x:auto;"><table><thead><tr><th style="background:#1e293b; color:#fff;">Atacante / Defensor</th>';

    for (var i = 0; i < NIVEIS_DANO.length; i++) {
      html += "<th>" + NIVEIS_DANO[i] + "</th>";
    }
    html += "</tr></thead><tbody>";

    for (var a = 0; a < NIVEIS_DANO.length; a++) {
      var atacante = NIVEIS_DANO[a];
      html +=
        '<tr><th style="background:#f3f4f6; font-weight:700;">' +
        atacante +
        "</th>";
      for (var d = 0; d < NIVEIS_DANO.length; d++) {
        var defensor = NIVEIS_DANO[d];
        var pontos = MATRIZ_DANO_OFICIAL[atacante][defensor];
        html +=
          '<td style="text-align:center;"><strong>' +
          pontos[0] +
          "</strong> / " +
          pontos[1] +
          "</td>";
      }
      html += "</tr>";
    }

    html +=
      '</tbody></table></div><p style="margin-top:15px; font-size:0.9em; color:#6b7280; text-align:center;"><strong>Legenda:</strong> Pontos do Atacante / Pontos do Defensor</p>';

    section.innerHTML += html;
    content.appendChild(section);
  },
};

var Ranking = {
  filtroAtual: "todas",

  render: async function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Ranking de Pontuacao"));

    section.innerHTML +=
      '<div style="background: #f9fafb; padding: 16px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e5e7eb;">' +
      '<div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">' +
      '<label style="margin: 0; font-weight: 700;">Filtrar por Classe:</label>' +
      '<div style="display: flex; gap: 8px; flex-wrap: wrap;">' +
      '<button id="btnFiltroTodas" class="btn-filtro ' +
      (this.filtroAtual === "todas" ? "active" : "") +
      '" onclick="Ranking.filtrar(\'todas\')">Todas</button>' +
      '<button id="btnFiltroAnt" class="btn-filtro ' +
      (this.filtroAtual === "Ant" ? "active" : "") +
      '" onclick="Ranking.filtrar(\'Ant\')">Ant</button>' +
      '<button id="btnFiltroCupim" class="btn-filtro ' +
      (this.filtroAtual === "Cupim" ? "active" : "") +
      '" onclick="Ranking.filtrar(\'Cupim\')">Cupim</button>' +
      '</div></div></div><div id="rankingTable"></div>';

    content.appendChild(section);
    await this.renderTabela();
  },

  filtrar: async function (classe) {
    this.filtroAtual = classe;
    var buttons = document.querySelectorAll(".btn-filtro");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.remove("active");
    }
    var btnId = "btnFiltro" + (classe === "todas" ? "Todas" : classe);
    document.getElementById(btnId).classList.add("active");
    await this.renderTabela();
  },

  renderTabela: async function () {
    var container = document.getElementById("rankingTable");
    var robos = await dataManager.getRobos();

    var lista = [];
    for (var nome in robos) {
      lista.push({
        nome: nome,
        pontos: robos[nome].pontos || 0,
        equipe: robos[nome].equipe || "",
        classe: robos[nome].classe || "",
      });
    }

    if (this.filtroAtual !== "todas") {
      var filtro = this.filtroAtual;
      lista = lista.filter(function (item) {
        return item.classe === filtro;
      });
    }

    lista.sort(function (a, b) {
      return b.pontos - a.pontos;
    });

    if (lista.length === 0) {
      container.innerHTML =
        '<div style="text-align: center; padding: 40px; color: #6b7280;"><p>Nenhum robo encontrado</p></div>';
      return;
    }

    var html =
      "<table><thead><tr><th>Posicao</th><th>Robo</th><th>Equipe</th><th>Classe</th><th>Pontos</th></tr></thead><tbody>";

    for (var i = 0; i < lista.length; i++) {
      var item = lista[i];
      var medal = i === 0 ? "1o" : i === 1 ? "2o" : i === 2 ? "3o" : "";
      var style =
        i === 0
          ? "background:#fef3c7;"
          : i === 1
          ? "background:#e5e7eb;"
          : i === 2
          ? "background:#fed7aa;"
          : "";

      html +=
        '<tr style="' +
        style +
        '"><td><strong>' +
        medal +
        " " +
        (i + 1) +
        "</strong></td><td><strong>" +
        DOM.escape(item.nome) +
        "</strong></td><td>" +
        DOM.escape(item.equipe) +
        "</td><td>" +
        DOM.escape(item.classe || "-") +
        '</td><td><strong style="font-size:18px; color:#10b981;">' +
        Formatters.number(item.pontos, 1) +
        "</strong></td></tr>";
    }

    html += "</tbody></table>";
    container.innerHTML = html;
  },
};

var Relatorios = {
  render: async function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Historico de Inspecoes"));

    var relatorios = await dataManager.getRelatorios();

    if (relatorios.length === 0) {
      section.innerHTML += "<p>Nenhum relatorio de inspecao gerado ainda.</p>";
    } else {
      var html =
        '<div style="display: flex; flex-direction: column; gap: 12px;">';

      var reversed = relatorios.slice().reverse();
      for (var i = 0; i < reversed.length; i++) {
        var rel = reversed[i];
        var aprovados = 0;
        for (var j = 0; j < rel.resultados.length; j++) {
          if (rel.resultados[j].status === "aprovado") aprovados++;
        }
        var reprovados = rel.resultados.length - aprovados;
        var statusColor = reprovados > 0 ? "#ef4444" : "#10b981";
        var statusText = reprovados === 0 ? "Aprovado" : "Pendencias";

        html +=
          '<div style="border: 1px solid #e5e7eb; border-left: 5px solid ' +
          statusColor +
          '; padding: 16px; border-radius: 8px; background: #fff;">' +
          '<div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">' +
          '<div><strong style="font-size: 16px; color: #1f2937;">' +
          DOM.escape(rel.robo) +
          "</strong>" +
          '<span style="margin-left: 12px; padding: 4px 8px; background: #f3f4f6; border-radius: 4px; font-size: 12px;">' +
          rel.tipo +
          "</span></div>" +
          '<span style="color: ' +
          statusColor +
          '; font-weight: 700;">' +
          statusText +
          "</span></div>" +
          '<div style="font-size: 13px; color: #6b7280;"><span>' +
          Formatters.date(rel.criadoEm) +
          "</span>" +
          '<span style="margin-left: 16px;">' +
          aprovados +
          " aprovados</span>" +
          (reprovados > 0
            ? '<span style="margin-left: 16px; color: ' +
              statusColor +
              ';">' +
              reprovados +
              " reprovados</span>"
            : "") +
          "</div></div>";
      }

      html += "</div>";
      section.innerHTML += html;
    }

    content.appendChild(section);
  },
};

var Inspecao = {
  itensChecklist: {
    estatica: [
      {
        titulo: "Dispositivo de suspensao",
        desc: "Robo pode ser suspenso sem tocar rodas",
      },
      { titulo: "Isolamento eletrico", desc: "Fiacao e terminais isolados" },
      {
        titulo: "Protecao de partes afiadas",
        desc: "Estrutura protege partes cortantes",
      },
      { titulo: "Chave geral", desc: "ON/OFF claramente identificado" },
      { titulo: "Indicador de alimentacao", desc: "LED/Lampada visivel" },
      { titulo: "Trava de arma", desc: "Sistema de travamento" },
      { titulo: "Bateria", desc: "Bateria adequada" },
      { titulo: "LiPo Sack", desc: "Para baterias LiPo" },
    ],
    dinamica: [
      { titulo: "Verificacao de peso", desc: "Peso dentro dos limites" },
      { titulo: "Sistema de transmissao", desc: "Sem interferencia" },
      {
        titulo: "Locomocao controlada",
        desc: "Atravessa arena em menos de 1 minuto",
      },
      { titulo: "Teste de fail-safe", desc: "Para com perda de sinal" },
      {
        titulo: "Tempo de parada da arma",
        desc: "Para em menos de 60 segundos",
      },
    ],
  },

  render: async function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Nova Inspecao"));

    var robos = await dataManager.getRobos();
    var robosList = Object.keys(robos);

    if (robosList.length === 0) {
      section.innerHTML +=
        '<p style="color: #ef4444;">Nenhum robo cadastrado.</p>';
      content.appendChild(section);
      return;
    }

    var optionsHtml = "";
    for (var i = 0; i < robosList.length; i++) {
      optionsHtml +=
        '<option value="' +
        DOM.escape(robosList[i]) +
        '">' +
        DOM.escape(robosList[i]) +
        "</option>";
    }

    section.innerHTML +=
      '<div class="form-grid">' +
      '<div><label>Robo:</label><select id="inspecaoRobo">' +
      optionsHtml +
      "</select></div>" +
      '<div><label>Tipo de Inspecao:</label><select id="inspecaoTipo"><option value="estatica">Inspecao Estatica</option><option value="dinamica">Inspecao Dinamica</option></select></div></div>' +
      '<div id="listaChecklist" style="margin-top: 20px;"></div>' +
      '<button id="btnSalvarRelatorio" class="btn-save" style="margin-top: 20px; width: 100%;">Gerar Relatorio</button>';

    content.appendChild(section);

    var self = this;
    setTimeout(function () {
      document.getElementById("inspecaoTipo").onchange = function () {
        self.renderItens();
      };
      document.getElementById("btnSalvarRelatorio").onclick = function () {
        self.salvarRelatorio();
      };
      self.renderItens();
    }, 0);
  },

  renderItens: function () {
    var tipo = document.getElementById("inspecaoTipo").value;
    var container = document.getElementById("listaChecklist");
    container.innerHTML = "";

    var itens = this.itensChecklist[tipo];

    for (var i = 0; i < itens.length; i++) {
      var item = itens[i];
      var div = DOM.create("div", {
        className: "inspection-item",
        style: {
          background: "#f9f9f9",
          padding: "15px",
          marginBottom: "12px",
          borderRadius: "8px",
          border: "1px solid #e5e7eb",
        },
      });

      div.innerHTML =
        '<div style="border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 10px;">' +
        '<p style="margin: 0 0 4px 0; font-weight: 700; color: #1f2937;">' +
        DOM.escape(item.titulo) +
        "</p>" +
        '<small style="color: #6b7280;">' +
        DOM.escape(item.desc) +
        "</small></div>" +
        '<div class="inspection-controls">' +
        '<select class="status-select" data-titulo="' +
        DOM.escape(item.titulo) +
        '">' +
        '<option value="aprovado">Aprovado</option><option value="reprovado">Reprovado</option></select>' +
        '<input type="text" class="obs-input" placeholder="Observacoes (opcional)"></div>';

      container.appendChild(div);
    }
  },

  salvarRelatorio: async function () {
    try {
      var robo = document.getElementById("inspecaoRobo").value;
      var tipo = document.getElementById("inspecaoTipo").value;

      Validators.required(robo, "Robo");

      var cards = document.querySelectorAll("#listaChecklist > div");
      var resultados = [];

      for (var i = 0; i < cards.length; i++) {
        var div = cards[i];
        var select = div.querySelector(".status-select");
        var titulo = select.dataset.titulo;
        var status = select.value;
        var obs = div.querySelector(".obs-input").value.trim();

        resultados.push({ titulo: titulo, status: status, obs: obs });
      }

      var relatorio = {
        robo: robo,
        tipo: tipo === "estatica" ? "Estatica" : "Dinamica",
        resultados: resultados,
      };

      await dataManager.addRelatorio(relatorio);

      toast.success("Relatorio de inspecao salvo com sucesso!");

      setTimeout(function () {
        Relatorios.render();
      }, 500);
    } catch (error) {
      toast.error(error.message);
    }
  },
};

window.TabelaDano = TabelaDano;
window.Ranking = Ranking;
window.Relatorios = Relatorios;
window.Inspecao = Inspecao;
