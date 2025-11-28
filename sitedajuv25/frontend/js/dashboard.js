// ============================================
// ARQUIVO: dashboard.js - Dashboard Admin/Staff
// Integrado com API
// ============================================

var Dashboard = {
  render: async function () {
    DOM.clear("#content");
    var content = document.getElementById("content");

    content.appendChild(await this.renderCompeticaoSection());
    content.appendChild(this.renderRoboSection());

    var robos = await dataManager.getRobos();
    if (Object.keys(robos).length > 0) {
      content.appendChild(this.renderRobosListSection(robos));
    }
  },

  renderCompeticaoSection: async function () {
    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Informacoes da Competicao"));

    var competicao = await dataManager.getCompeticao();

    var formGrid = DOM.create("div", { className: "form-grid" });
    formGrid.innerHTML =
      '<div class="full"><label>Nome da Competicao:</label><input type="text" id="compNome" value="' +
      DOM.escape(competicao.nome || "") +
      '" placeholder="Ex: TRIF 2025"></div>' +
      '<div class="full"><label>Local:</label><input type="text" id="compLocal" value="' +
      DOM.escape(competicao.local || "") +
      '" placeholder="Ex: IFSP"></div>' +
      '<div class="full"><label>Data:</label><input type="date" id="compData" value="' +
      (competicao.data || "") +
      '"></div>' +
      '<div class="full"><label>Descricao:</label><textarea id="compDesc" rows="3" placeholder="Descricao do evento...">' +
      DOM.escape(competicao.descricao || "") +
      "</textarea></div>" +
      '<div class="full" style="display: flex; justify-content: flex-end; gap: 10px;"><button id="btnLimparCompeticao" class="btn-edit">Limpar Campos</button><button id="btnSalvarCompeticao" class="btn-save">Salvar Competicao</button></div>';

    section.appendChild(formGrid);

    var session = authService.getSession();
    if (session && session.role === "admin") {
      var adminSection = DOM.create("div", {
        style: {
          marginTop: "30px",
          padding: "20px",
          background: "#fef2f2",
          border: "2px solid #fca5a5",
          borderRadius: "10px",
        },
      });
      adminSection.innerHTML =
        '<h4 style="margin: 0 0 12px 0; color: #991b1b;">Gerenciamento do Sistema</h4>' +
        '<p style="margin: 0 0 12px 0; color: #7f1d1d; font-size: 14px;"><strong>Atencao:</strong> Estas acoes sao irreversiveis. </p>' +
        '<div style="display: flex; gap: 10px;"><button id="btnLimparSistemaAdmin" class="btn-danger" style="flex: 1;">Limpar Todo o Sistema</button><button id="btnExportarDados" class="btn-edit" style="flex: 1;">Exportar Dados</button></div>';
      section.appendChild(adminSection);
    }

    setTimeout(function () {
      document.getElementById("btnLimparCompeticao").onclick = function () {
        Dashboard.limparCompeticao();
      };
      document.getElementById("btnSalvarCompeticao").onclick = function () {
        Dashboard.salvarCompeticao();
      };

      if (session && session.role === "admin") {
        document.getElementById("btnLimparSistemaAdmin").onclick = function () {
          Dashboard.limparSistemaCompleto();
        };
        document.getElementById("btnExportarDados").onclick = function () {
          Dashboard.exportarDados();
        };
      }
    }, 0);

    return section;
  },

  renderRoboSection: function () {
    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Cadastro de Robo"));

    var formGrid = DOM.create("div", { className: "form-grid" });
    formGrid.innerHTML =
      '<div><label>Nome do Robo:</label><input type="text" id="roboNome" placeholder="Ex: Destruidor 3000" required></div>' +
      '<div><label>Equipe:</label><input type="text" id="roboEquipe" placeholder="Nome da equipe"></div>' +
      '<div><label>Classe:</label><select id="roboClasse"><option value="">Selecione a classe</option><option value="Ant">Ant (ate 150g)</option><option value="Cupim">Cupim (ate 3kg)</option></select></div>' +
      '<div><label>Peso (g):</label><input type="number" id="roboPeso" placeholder="3000" min="0"></div>' +
      '<div class="full"><label>Descricao:</label><textarea id="roboDesc" rows="2" placeholder="Descricao do robo..."></textarea></div>' +
      '<div class="full"><label>Foto:</label><input type="file" id="roboFoto" accept="image/*"></div>' +
      '<div class="full" style="display: flex; justify-content: flex-end; gap: 10px;"><button id="btnLimparRobo" class="btn-edit">Limpar Campos</button><button id="btnSalvarRobo" class="btn-save">Salvar Robo</button></div>';

    section.appendChild(formGrid);

    setTimeout(function () {
      document.getElementById("btnLimparRobo").onclick = function () {
        Dashboard.limparRobo();
      };
      document.getElementById("btnSalvarRobo").onclick = function () {
        Dashboard.salvarRobo();
      };
    }, 0);

    return section;
  },

  renderRobosListSection: function (robos) {
    var section = DOM.create("section", { className: "section" });
    section.appendChild(DOM.createTitle("Robos Cadastrados"));

    var tableHtml =
      "<table><thead><tr><th>Foto</th><th>Nome</th><th>Classe</th><th>Peso</th><th>Pontos</th><th>Acoes</th></tr></thead><tbody>";

    for (var nome in robos) {
      var robo = robos[nome];
      var img = robo.fotoBase64
        ? '<img src="' +
          robo.fotoBase64 +
          '" class="robo-thumb" alt="' +
          DOM.escape(nome) +
          '">'
        : '<div class="robo-thumb-placeholder">SF</div>';
      var classeIcon =
        robo.classe === "Ant" ? "Ant" : robo.classe === "Cupim" ? "Cupim" : "";

      tableHtml +=
        "<tr><td>" +
        img +
        "</td><td><strong>" +
        DOM.escape(nome) +
        '</strong><br><small style="color: #6b7280;">' +
        DOM.escape(robo.equipe || "Sem equipe") +
        "</small></td><td>" +
        classeIcon +
        " " +
        DOM.escape(robo.classe || "-") +
        "</td><td>" +
        (robo.peso || 0) +
        "g</td><td><strong>" +
        Formatters.number(robo.pontos || 0, 1) +
        "</strong></td><td><button onclick=\"Dashboard.editarRobo('" +
        DOM.escape(nome) +
        '\')" class="btn-edit" style="padding: 6px 10px; font-size: 12px;">Editar</button> <button onclick="Dashboard.excluirRobo(\'' +
        DOM.escape(nome) +
        '\')" class="btn-danger" style="padding: 6px 10px; font-size: 12px;">Excluir</button></td></tr>';
    }

    tableHtml += "</tbody></table>";
    section.innerHTML += tableHtml;

    return section;
  },

  limparCompeticao: function () {
    document.getElementById("compNome").value = "";
    document.getElementById("compLocal").value = "";
    document.getElementById("compData").value = "";
    document.getElementById("compDesc").value = "";
    toast.info("Campos limpos");
  },

  salvarCompeticao: async function () {
    try {
      var dados = {
        nome: document.getElementById("compNome").value.trim(),
        local: document.getElementById("compLocal").value.trim(),
        data: document.getElementById("compData").value,
        descricao: document.getElementById("compDesc").value.trim(),
      };

      Validators.required(dados.nome, "Nome da competicao");

      await dataManager.saveCompeticao(dados);
      toast.success("Competicao salva com sucesso!");
    } catch (error) {
      toast.error(error.message);
    }
  },

  limparRobo: function () {
    document.getElementById("roboNome").value = "";
    document.getElementById("roboEquipe").value = "";
    document.getElementById("roboClasse").value = "";
    document.getElementById("roboPeso").value = "";
    document.getElementById("roboDesc").value = "";
    document.getElementById("roboFoto").value = "";
    toast.info("Campos limpos");
  },

  salvarRobo: async function () {
    try {
      var nome = document.getElementById("roboNome").value.trim();
      Validators.required(nome, "Nome do robo");

      var fileInput = document.getElementById("roboFoto");
      var foto64 = await Dashboard.processarFoto(fileInput);

      var roboExistente = await dataManager.getRobo(nome);

      var dados = {
        equipe: document.getElementById("roboEquipe").value.trim(),
        classe: document.getElementById("roboClasse").value.trim(),
        peso: parseInt(document.getElementById("roboPeso").value) || 0,
        descricao: document.getElementById("roboDesc").value.trim(),
        fotoBase64: foto64 || (roboExistente ? roboExistente.fotoBase64 : null),
      };

      await dataManager.addRobo(nome, dados);

      toast.success(
        roboExistente
          ? 'Robo "' + nome + '" atualizado!'
          : 'Robo "' + nome + '" cadastrado!'
      );

      Dashboard.limparRobo();
      await Dashboard.render();
    } catch (error) {
      toast.error(error.message);
    }
  },

  processarFoto: function (fileInput) {
    return new Promise(function (resolve, reject) {
      if (!fileInput.files[0]) {
        resolve(null);
        return;
      }

      var reader = new FileReader();
      reader.onload = function (e) {
        resolve(e.target.result);
      };
      reader.onerror = function () {
        reject(new Error("Erro ao processar imagem"));
      };
      reader.readAsDataURL(fileInput.files[0]);
    });
  },

  editarRobo: async function (nome) {
    var robo = await dataManager.getRobo(nome);
    if (!robo) {
      toast.error("Robo nao encontrado");
      return;
    }

    document.getElementById("roboNome").value = nome;
    document.getElementById("roboEquipe").value = robo.equipe || "";
    document.getElementById("roboClasse").value = robo.classe || "";
    document.getElementById("roboPeso").value = robo.peso || "";
    document.getElementById("roboDesc").value = robo.descricao || "";

    toast.info("Dados carregados.  Edite e clique em Salvar.");

    document
      .getElementById("roboNome")
      .scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("roboNome").focus();
  },

  excluirRobo: async function (nome) {
    if (await Confirm.delete(nome)) {
      try {
        await dataManager.deleteRobo(nome);
        toast.success('Robo "' + nome + '" excluido');
        await Dashboard.render();
      } catch (error) {
        toast.error(error.message);
      }
    }
  },

  limparSistemaCompleto: async function () {
    var confirmacao = prompt(
      'ATENCAO CRITICA!\n\nDigite "APAGAR TUDO" para confirmar:'
    );

    if (confirmacao === "APAGAR TUDO") {
      try {
        await dataManager.clearAllData();
        toast.success("Sistema limpo!  Todos os dados foram apagados.", 5000);
        setTimeout(function () {
          window.location.reload();
        }, 2000);
      } catch (error) {
        toast.error("Erro ao limpar sistema: " + error.message);
      }
    } else if (confirmacao !== null) {
      toast.info("Operacao cancelada.");
    }
  },

  exportarDados: async function () {
    try {
      var dados = {
        competicao: await dataManager.getCompeticao(),
        robos: await dataManager.getRobos(),
        partidas: await dataManager.getPartidas(),
        relatorios: await dataManager.getRelatorios(),
        exportadoEm: new Date().toISOString(),
        versao: "TRIF 2025 v1.0",
      };

      var json = JSON.stringify(dados, null, 2);
      var blob = new Blob([json], { type: "application/json" });
      var url = URL.createObjectURL(blob);

      var a = document.createElement("a");
      a.href = url;
      a.download = "trif-backup-" + Date.now() + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Dados exportados com sucesso!");
    } catch (error) {
      toast.error("Erro ao exportar dados: " + error.message);
    }
  },
};

window.Dashboard = Dashboard;
