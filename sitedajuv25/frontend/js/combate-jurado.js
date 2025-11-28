// ============================================
// ARQUIVO: combate-jurado.js - Painel do Jurado
// Integrado com API FastAPI
// ============================================

var CombateJurado = {
  partidaAtual: null,
  juradoId: null,

  init: function () {
    var session = authService.getSession();
    this.juradoId = session.juradoId;
  },

  render: function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    var section = DOM.create("section", { className: "section" });
    var session = authService.getSession();
    section.appendChild(
      DOM.createTitle("Painel de Julgamento - " + session.name)
    );

    section.innerHTML +=
      '<div style="background: #f0fdf4; border: 2px solid #86efac; border-radius: 10px; padding: 16px; margin-bottom: 20px;">' +
      '<p style="margin: 0 0 12px 0; font-weight: 700; color: #166534;">Carregar Partida para Julgamento</p>' +
      '<div style="display: flex; gap: 10px;">' +
      '<input type="text" id="partidaId" placeholder="Digite o ID da partida" style="flex: 1;">' +
      '<button id="btnCarregar" class="btn-save">Carregar Partida</button>' +
      "</div>" +
      "</div>" +
      '<div id="formJulgamento"></div>';

    content.appendChild(section);

    var self = this;
    setTimeout(function () {
      document.getElementById("btnCarregar").onclick = function () {
        self.carregarPartida();
      };
    }, 0);
  },

  carregarPartida: async function () {
    try {
      var id = document.getElementById("partidaId").value.trim();
      Validators.required(id, "ID da partida");

      var partida = await dataManager.getPartida(id);

      if (!partida) {
        throw new Error("Partida nao encontrada");
      }

      if (partida.status === "finalizada") {
        throw new Error("Esta partida ja foi finalizada");
      }

      this.partidaAtual = partida;
      await this.renderFormularioJulgamento();
      toast.success("Partida carregada com sucesso!");
    } catch (error) {
      toast.error(error.message);
    }
  },

  renderFormularioJulgamento: async function () {
    var form = document.getElementById("formJulgamento");
    form.style.display = "block";

    var juradoKey = "jurado" + this.juradoId;
    var julgamentosFeitos = this.partidaAtual.julgamentos[juradoKey] || [];

    var html =
      '<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 12px; margin-bottom: 20px; text-align: center;">' +
      '<h3 style="margin: 0 0 8px 0; color: white;">' +
      DOM.escape(this.partidaAtual.robo1) +
      " vs " +
      DOM.escape(this.partidaAtual.robo2) +
      "</h3>" +
      '<p style="margin: 0; opacity: 0.9;">ID da Partida: ' +
      this.partidaAtual.id +
      "</p>" +
      "</div>";

    var isResponsavelDano = await dataManager.isJuradoResponsavelDano(
      this.partidaAtual.id,
      this.juradoId
    );

    if (isResponsavelDano && !this.partidaAtual.danoConsensual) {
      html += this.renderFormularioDefinicaoDano();
    } else if (this.partidaAtual.danoConsensual) {
      html += this.renderDanoFixo();
      html += this.renderRound(julgamentosFeitos, true);
    } else if (
      this.partidaAtual.status === "aguardando_dano" &&
      !isResponsavelDano
    ) {
      html += this.renderAguardandoDano();
    } else {
      html += this.renderInfoAgressividade();
      html += this.renderRound(julgamentosFeitos, false);
    }

    form.innerHTML = html;

    var self = this;
    if (isResponsavelDano && !this.partidaAtual.danoConsensual) {
      setTimeout(function () {
        document.getElementById("btnDefinirDano").onclick = function () {
          self.definirDanoConsensual();
        };
        document.getElementById("danoR1").onchange = function () {
          self.atualizarPreviewDano();
        };
        document.getElementById("danoR2").onchange = function () {
          self.atualizarPreviewDano();
        };
        self.atualizarPreviewDano();
      }, 0);
    } else if (
      !this.partidaAtual.danoConsensual &&
      julgamentosFeitos.length === 0
    ) {
      setTimeout(function () {
        var btn = document.getElementById("btnRound_1");
        if (btn) {
          btn.onclick = function () {
            self.confirmarRound();
          };
        }

        var selector = document.getElementById("agressividadeSelector_1");
        if (selector) {
          var buttons = selector.querySelectorAll(".btn-agressividade");
          for (var i = 0; i < buttons.length; i++) {
            (function (btnEl) {
              btnEl.addEventListener("click", function () {
                self.selecionarAgressividade(btnEl);
              });
            })(buttons[i]);
          }
        }
      }, 0);
    }
  },

  renderFormularioDefinicaoDano: function () {
    var niveisOptions = "";
    for (var i = 0; i < NIVEIS_DANO.length; i++) {
      niveisOptions +=
        '<option value="' +
        NIVEIS_DANO[i] +
        '">' +
        NIVEIS_DANO[i] +
        "</option>";
    }

    return (
      '<div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 10px; padding: 20px; margin-bottom: 20px;">' +
      '<h4 style="margin: 0 0 12px 0; color: #92400e;">Voce e o Ultimo Jurado - Defina o Dano Consensual</h4>' +
      '<p style="margin: 0 0 16px 0; color: #78350f; font-size: 14px;">Converse com os outros jurados e registre a decisao consensual.</p>' +
      '<div class="form-grid" style="margin-bottom: 16px;">' +
      "<div>" +
      '<label style="font-weight: 700; color: #92400e;">Dano em ' +
      DOM.escape(this.partidaAtual.robo1) +
      ":</label>" +
      '<select id="danoR1" style="border: 2px solid #f59e0b;">' +
      niveisOptions +
      "</select>" +
      "</div>" +
      "<div>" +
      '<label style="font-weight: 700; color: #92400e;">Dano em ' +
      DOM.escape(this.partidaAtual.robo2) +
      ":</label>" +
      '<select id="danoR2" style="border: 2px solid #f59e0b;">' +
      niveisOptions +
      "</select>" +
      "</div>" +
      "</div>" +
      '<div id="previewDanoConsensual" style="background: white; padding: 16px; border-radius: 8px; border: 2px solid #fbbf24; margin-bottom: 16px;">' +
      '<p style="margin: 0 0 12px 0; font-weight: 700; color: #1f2937; text-align: center;">Preview dos Pontos</p>' +
      '<div style="display: flex; gap: 20px; justify-content: center; align-items: center;">' +
      '<div style="text-align: center;">' +
      '<div style="font-weight: 600; color: #6b7280;">' +
      DOM.escape(this.partidaAtual.robo1) +
      "</div>" +
      '<div id="previewPtsR1" style="font-size: 36px; font-weight: 900; color: #10b981;">9</div>' +
      "</div>" +
      '<div style="font-size: 24px; color: #9ca3af;">VS</div>' +
      '<div style="text-align: center;">' +
      '<div style="font-weight: 600; color: #6b7280;">' +
      DOM.escape(this.partidaAtual.robo2) +
      "</div>" +
      '<div id="previewPtsR2" style="font-size: 36px; font-weight: 900; color: #10b981;">9</div>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<button id="btnDefinirDano" class="btn-save" style="width: 100%;">Confirmar Dano e Finalizar Partida</button>' +
      "</div>"
    );
  },

  renderAguardandoDano: function () {
    return (
      '<div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 20px;">' +
      '<h4 style="margin: 0 0 12px 0; color: #92400e;">Aguardando Jurado ' +
      this.partidaAtual.juradoResponsavelDano +
      "</h4>" +
      '<p style="margin: 0; color: #78350f;">O Jurado ' +
      this.partidaAtual.juradoResponsavelDano +
      " foi o ultimo a completar e definira o dano. </p>" +
      '<button onclick="CombateJurado.recarregarPartida()" class="btn-edit" style="margin-top: 16px;">Recarregar Partida</button>' +
      "</div>" +
      '<div style="background: #e0f2fe; border: 2px solid #3b82f6; border-radius: 10px; padding: 16px;">' +
      '<h4 style="margin: 0 0 12px 0; color: #1e40af;">Voce ja completou sua avaliacao! </h4>' +
      "</div>"
    );
  },

  recarregarPartida: async function () {
    if (this.partidaAtual && this.partidaAtual.id) {
      document.getElementById("partidaId").value = this.partidaAtual.id;
      await this.carregarPartida();
    }
  },

  renderInfoAgressividade: function () {
    var juradoKey = "jurado" + this.juradoId;
    var totalJulgado = (this.partidaAtual.julgamentos[juradoKey] || []).length;

    return (
      '<div style="background: #e0f2fe; border: 2px solid #3b82f6; border-radius: 10px; padding: 16px; margin-bottom: 20px;">' +
      '<h4 style="margin: 0 0 12px 0; color: #1e40af;">Julgue a Agressividade</h4>' +
      '<p style="margin: 0; color: #1e3a8a; font-size: 14px;">Progresso: <strong>' +
      (totalJulgado > 0 ? "1/1 round julgado" : "0/1 rounds julgados") +
      "</strong></p>" +
      "</div>"
    );
  },

  renderDanoFixo: function () {
    return (
      '<div style="background: #dcfce7; border: 2px solid #10b981; border-radius: 10px; padding: 16px; margin-bottom: 20px;">' +
      '<h4 style="margin: 0 0 12px 0; color: #065f46;">Dano Consensual Definido</h4>' +
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 12px;">' +
      '<div style="background: white; padding: 12px; border-radius: 8px; border: 1px solid #86efac;">' +
      '<div style="font-weight: 700; color: #1f2937;">' +
      DOM.escape(this.partidaAtual.robo1) +
      "</div>" +
      '<div style="font-size: 14px; color: #6b7280;">Dano: <strong>' +
      this.partidaAtual.danoConsensual.danoR1 +
      "</strong></div>" +
      '<div style="font-size: 28px; font-weight: 900; color: #10b981;">' +
      this.partidaAtual.danoConsensual.pontosDanoR1 +
      " pts</div>" +
      "</div>" +
      '<div style="background: white; padding: 12px; border-radius: 8px; border: 1px solid #86efac;">' +
      '<div style="font-weight: 700; color: #1f2937;">' +
      DOM.escape(this.partidaAtual.robo2) +
      "</div>" +
      '<div style="font-size: 14px; color: #6b7280;">Dano: <strong>' +
      this.partidaAtual.danoConsensual.danoR2 +
      "</strong></div>" +
      '<div style="font-size: 28px; font-weight: 900; color: #10b981;">' +
      this.partidaAtual.danoConsensual.pontosDanoR2 +
      " pts</div>" +
      "</div>" +
      "</div>" +
      "</div>"
    );
  },

  renderRound: function (julgamentosFeitos, isVisualizacao) {
    var html = '<div class="round-card" id="round1"><h4>Rodada Unica</h4>';
    var jaJulgado = julgamentosFeitos.length > 0;

    if (jaJulgado) {
      var j = julgamentosFeitos[0];
      html +=
        '<div style="background: #f0fdf4; padding: 12px; border-radius: 8px; border: 1px solid #86efac;">' +
        '<p style="margin: 0; color: #166534; font-weight: 600;">Rodada julgada</p>' +
        '<p style="margin: 8px 0 0 0; font-size: 14px; color: #6b7280;">Agressividade: ' +
        j.pontosAgrR1 +
        " x " +
        j.pontosAgrR2 +
        "</p>" +
        "</div>";
    } else if (!isVisualizacao) {
      html +=
        '<div style="margin-top: 20px;">' +
        '<label style="display: block; text-align: center; margin-bottom: 10px; font-weight: 700; font-size: 16px;">Selecione a Agressividade</label>' +
        '<div class="agressividade-selector" id="agressividadeSelector_1">' +
        '<button type="button" class="btn-agressividade" data-agr="5,0">' +
        DOM.escape(this.partidaAtual.robo1) +
        " 5x0</button>" +
        '<button type="button" class="btn-agressividade" data-agr="4,1">' +
        DOM.escape(this.partidaAtual.robo1) +
        " 4x1</button>" +
        '<button type="button" class="btn-agressividade" data-agr="3,2">' +
        DOM.escape(this.partidaAtual.robo1) +
        " 3x2</button>" +
        '<button type="button" class="btn-agressividade" data-agr="2,3">' +
        DOM.escape(this.partidaAtual.robo2) +
        " 3x2</button>" +
        '<button type="button" class="btn-agressividade" data-agr="1,4">' +
        DOM.escape(this.partidaAtual.robo2) +
        " 4x1</button>" +
        '<button type="button" class="btn-agressividade" data-agr="0,5">' +
        DOM.escape(this.partidaAtual.robo2) +
        " 5x0</button>" +
        "</div>" +
        '<input type="hidden" id="agressividadeR_1" value="">' +
        "</div>" +
        '<button id="btnRound_1" class="btn-save" style="width: 100%; margin-top: 12px;" disabled>Confirmar Julgamento</button>';
    }

    html += "</div>";
    return html;
  },

  atualizarPreviewDano: function () {
    var danoR1 = document.getElementById("danoR1").value;
    var danoR2 = document.getElementById("danoR2").value;
    var pontos = dataManager.calcularPontosDano(danoR1, danoR2);
    document.getElementById("previewPtsR1").textContent = pontos[0];
    document.getElementById("previewPtsR2").textContent = pontos[1];
  },

  definirDanoConsensual: async function () {
    try {
      var danoR1 = document.getElementById("danoR1").value;
      var danoR2 = document.getElementById("danoR2").value;

      await dataManager.definirDanoConsensual(
        this.partidaAtual.id,
        this.juradoId,
        danoR1,
        danoR2
      );

      toast.success("Dano definido e partida finalizada!", 6000);

      this.partidaAtual = await dataManager.getPartida(this.partidaAtual.id);
      await this.renderFormularioJulgamento();
    } catch (error) {
      toast.error(error.message);
    }
  },

  selecionarAgressividade: function (button) {
    var selector = document.getElementById("agressividadeSelector_1");
    var input = document.getElementById("agressividadeR_1");
    var btnConfirmar = document.getElementById("btnRound_1");

    var buttons = selector.querySelectorAll(".btn-agressividade");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.remove("selected");
    }

    button.classList.add("selected");
    input.value = button.dataset.agr;
    btnConfirmar.disabled = false;
  },

  confirmarRound: async function () {
    try {
      var agressividade = document.getElementById("agressividadeR_1").value;
      Validators.required(agressividade, "Pontuacao de Agressividade");

      var partes = agressividade.split(",");
      var pontosAgrR1 = parseFloat(partes[0]);
      var pontosAgrR2 = parseFloat(partes[1]);

      await dataManager.addJulgamentoAgressividade(
        this.partidaAtual.id,
        this.juradoId,
        pontosAgrR1,
        pontosAgrR2
      );

      toast.success(
        "Agressividade registrada: " + pontosAgrR1 + " x " + pontosAgrR2,
        4000
      );

      this.partidaAtual = await dataManager.getPartida(this.partidaAtual.id);
      await this.renderFormularioJulgamento();

      var isResponsavel = await dataManager.isJuradoResponsavelDano(
        this.partidaAtual.id,
        this.juradoId
      );
      if (isResponsavel) {
        toast.info("Voce foi o ultimo!  Agora defina o dano consensual.", 7000);
      } else if (this.partidaAtual.status === "aguardando_dano") {
        toast.info(
          "Aguarde o Jurado " +
            this.partidaAtual.juradoResponsavelDano +
            " definir o dano.",
          5000
        );
      }
    } catch (error) {
      toast.error(error.message);
    }
  },
};

window.CombateJurado = CombateJurado;
