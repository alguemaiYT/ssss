// ============================================
// ARQUIVO: combate-staff.js - Controle de Combate (Staff)
// Integrado com API
// ============================================

var CombateStaff = {
  intervalId: null,

  render: async function () {
    this.clearInterval();
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Arena - Controle do Combate"));

    var robos = await dataManager.getRobos();
    var robosList = Object.keys(robos);

    if (robosList.length < 2) {
      section.innerHTML +=
        '<div style="background: #fef2f2; border: 2px solid #fca5a5; border-radius: 10px; padding: 20px; text-align: center;"><p style="margin: 0; color: #991b1b; font-weight: 600;">E necessario ter pelo menos 2 robos cadastrados para iniciar um combate.</p></div>';
      content.appendChild(section);
      return;
    }

    var optionsHtml = "";
    for (var i = 0; i < robosList.length; i++) {
      optionsHtml +=
        '<option value="' +
        DOM.escape(robosList[i]) +
        '"' +
        (i === 1 ? " selected" : "") +
        ">" +
        DOM.escape(robosList[i]) +
        "</option>";
    }

    section.innerHTML +=
      '<div id="setupCombate" style="background: #f9fafb; padding: 20px; border-radius: 10px; margin-bottom: 20px;">' +
      '<h4 style="margin: 0 0 16px 0; color: #1f2937;">Configuracao da Partida</h4>' +
      '<div class="form-grid"><div><label>Robo 1:</label><select id="robo1">' +
      optionsHtml.replace(" selected", "") +
      "</select></div>" +
      '<div><label>Robo 2:</label><select id="robo2">' +
      optionsHtml +
      "</select></div></div>" +
      '<div style="background: #eff6ff; border: 2px solid #93c5fd; border-radius: 10px; padding: 16px; margin: 20px 0;"><h4 style="margin: 0 0 12px 0; color: #1e40af;">Processo de Julgamento (1 ROUND)</h4><p style="margin: 0; font-size: 14px; color: #1e3a8a; line-height: 1.6;">1. Staff inicia a partida<br>2.  Todos os 3 jurados julgam a AGRESSIVIDADE<br>3. O ULTIMO jurado a completar define o dano<br>4. O sistema aplica o dano e finaliza a partida</p></div>' +
      '<div style="display: flex; gap: 10px; margin-top: 16px;"><button id="btnIniciar" class="btn-save" style="flex: 1;">Iniciar Nova Partida</button><button id="btnAtualizar" class="btn-edit">Atualizar Placar</button><button id="btnLimparDados" class="btn-danger">Limpar Sistema</button></div></div>' +
      '<div id="placarContainer"></div><div id="historicoContainer"></div><div id="historicoPartidasAnteriores" style="margin-top: 30px;"></div>';

    content.appendChild(section);

    setTimeout(function () {
      document.getElementById("btnIniciar").onclick = function () {
        CombateStaff.iniciarPartida();
      };
      document.getElementById("btnAtualizar").onclick = function () {
        CombateStaff.atualizarPlacar();
      };
      document.getElementById("btnLimparDados").onclick = function () {
        CombateStaff.limparSistema();
      };

      CombateStaff.atualizarPlacar();
      CombateStaff.renderHistoricoPartidas();
      CombateStaff.startAutoUpdate();
    }, 0);
  },

  iniciarPartida: async function () {
    try {
      var robo1 = document.getElementById("robo1").value;
      var robo2 = document.getElementById("robo2").value;

      if (robo1 === robo2) {
        throw new Error("Selecione robos diferentes!");
      }

      var partida = await dataManager.createPartida(robo1, robo2);

      toast.success(
        "Partida #" +
          partida.id +
          " iniciada!\n\n" +
          robo1 +
          " vs " +
          robo2 +
          "\n\nInforme aos jurados: ID " +
          partida.id,
        8000
      );

      await this.atualizarPlacar();
    } catch (error) {
      toast.error(error.message);
    }
  },

  atualizarPlacar: async function () {
    var partida = await dataManager.getPartidaAtual();
    var placarContainer = document.getElementById("placarContainer");
    var historicoContainer = document.getElementById("historicoContainer");

    if (!partida) {
      placarContainer.innerHTML =
        '<div style="background: #f3f4f6; padding: 20px; border-radius: 10px; text-align: center; color: #6b7280;"><p style="margin: 0;">Nenhuma partida ativa.  Inicie uma nova partida acima.</p></div>';
      historicoContainer.innerHTML = "";
      return;
    }

    var totalR1 = 0;
    var totalR2 = 0;
    var julgamentosAgressividade = 0;

    ["jurado1", "jurado2", "jurado3"].forEach(function (jurado) {
      julgamentosAgressividade += (partida.julgamentos[jurado] || []).length;
      (partida.julgamentos[jurado] || []).forEach(function (j) {
        if (j.pontosR1 !== null && j.pontosR2 !== null) {
          totalR1 += j.pontosR1;
          totalR2 += j.pontosR2;
        }
      });
    });

    var statusText = "Julgando Agressividade";
    var statusColor = "#3b82f6";

    if (partida.status === "finalizada") {
      statusText = "Partida Finalizada! ";
      statusColor = "#10b981";
      if (partida.resultado) {
        totalR1 = partida.resultado.pontosR1;
        totalR2 = partida.resultado.pontosR2;
      }
    } else if (partida.status === "aguardando_dano") {
      statusText =
        "Aguardando Jurado " + partida.juradoResponsavelDano + " definir dano";
      statusColor = "#f59e0b";
    }

    var progressoHtml = "";
    if (partida.status === "aguardando_agressividade") {
      progressoHtml =
        '<div style="margin-top: 12px; padding: 12px; background: rgba(59, 130, 246, 0.2); border: 2px solid #3b82f6; border-radius: 8px;"><p style="margin: 0; font-weight: 700; font-size: 14px; color: #1e40af;">Julgamentos de Agressividade: ' +
        julgamentosAgressividade +
        '/3</p><div style="background: rgba(255,255,255,0.5); height: 8px; border-radius: 4px; margin-top: 8px; overflow: hidden;"><div style="background: #3b82f6; height: 100%; width: ' +
        (julgamentosAgressividade / 3) * 100 +
        '%; transition: width 0.3s;"></div></div></div>';
    } else if (partida.status === "aguardando_dano") {
      progressoHtml =
        '<div style="margin-top: 12px; padding: 12px; background: rgba(251, 191, 36, 0.2); border: 2px solid #f59e0b; border-radius: 8px;"><p style="margin: 0; font-weight: 700; font-size: 14px; color: #92400e;">Todos julgaram (3/3)<br><strong>Jurado ' +
        partida.juradoResponsavelDano +
        "</strong> definira o dano</p></div>";
    } else if (partida.status === "finalizada" && partida.danoConsensual) {
      progressoHtml =
        '<div style="margin-top: 12px; padding: 12px; background: rgba(16, 185, 129, 0.2); border: 2px solid #10b981; border-radius: 8px;"><p style="margin: 0 0 8px 0; font-weight: 700; font-size: 14px; color: #065f46;">Dano: ' +
        partida.danoConsensual.danoR1 +
        " vs " +
        partida.danoConsensual.danoR2 +
        "</p></div>";
    }

    placarContainer.innerHTML =
      '<div class="placar-box" style="border: 4px solid ' +
      statusColor +
      ';"><h3>' +
      statusText +
      '</h3><p style="margin: 0; opacity: 0.9;">ID da Partida: <strong style="font-size: 28px; background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 6px;">#' +
      partida.id +
      "</strong></p>" +
      progressoHtml +
      '<div class="placar-scores"><div class="placar-score"><div class="name">' +
      DOM.escape(partida.robo1) +
      '</div><div class="points">' +
      totalR1 +
      '</div></div><div style="display: flex; align-items: center; font-size: 32px;">VS</div><div class="placar-score"><div class="name">' +
      DOM.escape(partida.robo2) +
      '</div><div class="points">' +
      totalR2 +
      "</div></div></div>" +
      (partida.status === "finalizada" && partida.resultado
        ? '<div style="margin-top: 20px; padding: 16px; background: rgba(255,255,255,0.2); border-radius: 8px;"><p style="margin: 0; font-size: 18px; font-weight: 700;">Vencedor: ' +
          DOM.escape(partida.resultado.vencedor) +
          "</p></div>"
        : "") +
      "</div>";

    this.renderHistorico(partida, historicoContainer);
  },

  renderHistorico: function (partida, container) {
    var html =
      '<div style="background: white; padding: 20px; border-radius: 10px; margin-top: 20px; border: 1px solid #e5e7eb;"><h4 style="margin: 0 0 16px 0; color: #1f2937;">Detalhamento por Jurado</h4>';

    ["jurado1", "jurado2", "jurado3"].forEach(function (jurado, idx) {
      var julgamentos = partida.julgamentos[jurado] || [];
      var temJulgamentos = julgamentos.length > 0;
      var juradoNum = idx + 1;

      var isResponsavel = partida.juradoResponsavelDano === juradoNum;
      var responsavelBadge = isResponsavel
        ? ' <span style="background: #f59e0b; color: white; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-left: 8px;">DEFINE DANO</span>'
        : "";

      html +=
        '<div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin-bottom: 12px; border-left: 4px solid ' +
        (temJulgamentos ? "#3b82f6" : "#d1d5db") +
        ';"><div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;"><strong style="font-size: 16px;">Jurado ' +
        juradoNum +
        responsavelBadge +
        '</strong><span style="color: ' +
        (temJulgamentos ? "#3b82f6" : "#6b7280") +
        '; font-weight: 600;">' +
        julgamentos.length +
        "/1 rodada</span></div>";

      if (temJulgamentos) {
        var j = julgamentos[0];
        html +=
          '<div style="background: white; padding: 12px; border-radius: 6px; border: 1px solid #93c5fd;"><div style="font-size: 13px; color: #3b82f6;">Agressividade: ' +
          j.pontosAgrR1 +
          " x " +
          j.pontosAgrR2 +
          "</div></div>";
      } else {
        html +=
          '<p style="margin: 0; color: #9ca3af; font-size: 14px;">Nenhum julgamento ainda</p>';
      }

      html += "</div>";
    });

    html += "</div>";
    container.innerHTML = html;
  },

  renderHistoricoPartidas: async function () {
    var container = document.getElementById("historicoPartidasAnteriores");
    var todasPartidas = await dataManager.getPartidas();
    var partidasFinalizadas = todasPartidas.filter(function (p) {
      return p.status === "finalizada";
    });

    if (partidasFinalizadas.length === 0) {
      container.innerHTML = "";
      return;
    }

    var html =
      '<div style="background: white; padding: 20px; border-radius: 10px; border: 1px solid #e5e7eb;"><h4 style="margin: 0 0 16px 0; color: #1f2937;">Historico de Partidas</h4><div style="display: flex; flex-direction: column; gap: 12px;">';

    partidasFinalizadas.reverse().forEach(function (partida) {
      if (!partida.resultado) return;

      var vencedor = partida.resultado.vencedor;
      var isRobo1Vencedor = vencedor === partida.robo1;

      html +=
        '<div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; display: flex; justify-content: space-between; align-items: center; gap: 16px;"><div style="flex: 1;"><div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;"><strong style="font-size: 18px; color: #1f2937; background: #f3f4f6; padding: 6px 12px; border-radius: 6px;">#' +
        partida.id +
        '</strong></div><div style="display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center;"><div style="text-align: right;"><div style="font-weight: ' +
        (isRobo1Vencedor ? "700" : "400") +
        "; color: " +
        (isRobo1Vencedor ? "#10b981" : "#6b7280") +
        ';">' +
        (isRobo1Vencedor ? "VENCEDOR " : "") +
        DOM.escape(partida.robo1) +
        '</div><div style="font-size: 20px; font-weight: 700; color: ' +
        (isRobo1Vencedor ? "#10b981" : "#6b7280") +
        ';">' +
        partida.resultado.pontosR1 +
        '</div></div><div style="font-size: 18px; font-weight: 700; color: #9ca3af;">VS</div><div style="text-align: left;"><div style="font-weight: ' +
        (!isRobo1Vencedor ? "700" : "400") +
        "; color: " +
        (!isRobo1Vencedor ? "#10b981" : "#6b7280") +
        ';">' +
        (!isRobo1Vencedor ? "VENCEDOR " : "") +
        DOM.escape(partida.robo2) +
        '</div><div style="font-size: 20px; font-weight: 700; color: ' +
        (!isRobo1Vencedor ? "#10b981" : "#6b7280") +
        ';">' +
        partida.resultado.pontosR2 +
        "</div></div></div></div><button onclick=\"CombateStaff.confirmarExclusaoPartida('" +
        partida.id +
        '\')" class="btn-danger" style="padding: 8px 12px; font-size: 13px;">Excluir</button></div>';
    });

    html += "</div></div>";
    container.innerHTML = html;
  },

  confirmarExclusaoPartida: async function (partidaId) {
    var partida = await dataManager.getPartida(partidaId);

    if (!partida) {
      toast.error("Partida nao encontrada");
      return;
    }

    if (
      await Confirm.ask(
        "Excluir partida #" +
          partidaId +
          "?\n\nOs pontos serao removidos do ranking.",
        "Confirmar Exclusao"
      )
    ) {
      try {
        await dataManager.deletePartida(partidaId);
        toast.success("Partida excluida!");

        await this.renderHistoricoPartidas();
        await this.atualizarPlacar();
      } catch (error) {
        toast.error(error.message);
      }
    }
  },

  limparSistema: async function () {
    var confirmacao = prompt(
      'ATENCAO CRITICA!\n\nDigite "CONFIRMAR" para apagar TODOS os dados:'
    );

    if (confirmacao === "CONFIRMAR") {
      try {
        await dataManager.clearAllData();
        toast.success("Sistema limpo!", 5000);
        setTimeout(function () {
          CombateStaff.render();
        }, 1000);
      } catch (error) {
        toast.error(error.message);
      }
    }
  },

  startAutoUpdate: function () {
    var self = this;
    this.intervalId = setInterval(async function () {
      await self.atualizarPlacar();
      await self.renderHistoricoPartidas();
    }, 3000);
  },

  clearInterval: function () {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  destroy: function () {
    this.clearInterval();
  },
};

window.CombateStaff = CombateStaff;
