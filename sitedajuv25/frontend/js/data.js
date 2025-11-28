// ============================================
// ARQUIVO: data.js - Gerenciador de Dados
// Integrado com API FastAPI
// ============================================

var MATRIZ_DANO_OFICIAL = {
  Trivial: {
    Trivial: [9, 9],
    Cosmetico: [10, 8],
    Menor: [12, 6],
    Significativo: [14, 4],
    Maior: [16, 2],
    Massivo: [18, 0],
  },
  Cosmetico: {
    Trivial: [8, 10],
    Cosmetico: [9, 9],
    Menor: [10, 8],
    Significativo: [12, 6],
    Maior: [14, 4],
    Massivo: [17, 1],
  },
  Menor: {
    Trivial: [6, 12],
    Cosmetico: [8, 10],
    Menor: [9, 9],
    Significativo: [11, 7],
    Maior: [13, 5],
    Massivo: [15, 3],
  },
  Significativo: {
    Trivial: [4, 14],
    Cosmetico: [6, 12],
    Menor: [7, 11],
    Significativo: [9, 9],
    Maior: [11, 7],
    Massivo: [13, 5],
  },
  Maior: {
    Trivial: [2, 16],
    Cosmetico: [4, 14],
    Menor: [5, 13],
    Significativo: [7, 11],
    Maior: [9, 9],
    Massivo: [11, 7],
  },
  Massivo: {
    Trivial: [0, 18],
    Cosmetico: [1, 17],
    Menor: [3, 15],
    Significativo: [5, 13],
    Maior: [7, 11],
    Massivo: [9, 9],
  },
};

var NIVEIS_DANO = [
  "Trivial",
  "Cosmetico",
  "Menor",
  "Significativo",
  "Maior",
  "Massivo",
];

var dataManager = {
  // === COMPETICAO ===
  getCompeticao: async function () {
    try {
      return await apiGet("/competicao");
    } catch (error) {
      console.error("Erro ao obter competicao:", error);
      return { nome: "", local: "", data: "", descricao: "" };
    }
  },

  saveCompeticao: async function (data) {
    return await apiPut("/competicao", data);
  },

  // === ROBOS ===
  getRobos: async function () {
    try {
      return await apiGet("/robos");
    } catch (error) {
      console.error("Erro ao obter robos:", error);
      return {};
    }
  },

  getRobo: async function (nome) {
    try {
      return await apiGet("/robos/" + encodeURIComponent(nome));
    } catch (error) {
      console.error("Erro ao obter robo:", error);
      return null;
    }
  },

  addRobo: async function (nome, dados) {
    return await apiPost("/robos", {
      nome: nome,
      equipe: dados.equipe,
      classe: dados.classe,
      peso: dados.peso,
      descricao: dados.descricao,
      foto_base64: dados.fotoBase64 || dados.foto_base64,
    });
  },

  deleteRobo: async function (nome) {
    return await apiDelete("/robos/" + encodeURIComponent(nome));
  },

  // === PARTIDAS ===
  getPartidas: async function () {
    try {
      return await apiGet("/partidas");
    } catch (error) {
      console.error("Erro ao obter partidas:", error);
      return [];
    }
  },

  getPartidaAtual: async function () {
    try {
      return await apiGet("/partidas/atual");
    } catch (error) {
      console.error("Erro ao obter partida atual:", error);
      return null;
    }
  },

  getPartida: async function (id) {
    try {
      return await apiGet("/partidas/" + id);
    } catch (error) {
      console.error("Erro ao obter partida:", error);
      return null;
    }
  },

  createPartida: async function (robo1, robo2) {
    return await apiPost("/partidas", { robo1: robo1, robo2: robo2 });
  },

  addJulgamentoAgressividade: async function (
    partidaId,
    juradoId,
    pontosAgrR1,
    pontosAgrR2
  ) {
    return await apiPost("/partidas/julgamento-agressividade", {
      partida_id: partidaId,
      jurado_id: juradoId,
      pontos_agr_r1: pontosAgrR1,
      pontos_agr_r2: pontosAgrR2,
    });
  },

  isJuradoResponsavelDano: async function (partidaId, juradoId) {
    var partida = await this.getPartida(partidaId);
    return partida && partida.juradoResponsavelDano === juradoId;
  },

  definirDanoConsensual: async function (partidaId, juradoId, danoR1, danoR2) {
    return await apiPost("/partidas/dano-consensual", {
      partida_id: partidaId,
      jurado_id: juradoId,
      dano_r1: danoR1,
      dano_r2: danoR2,
    });
  },

  deletePartida: async function (id) {
    return await apiDelete("/partidas/" + id);
  },

  // === RELATORIOS ===
  getRelatorios: async function () {
    try {
      return await apiGet("/relatorios");
    } catch (error) {
      console.error("Erro ao obter relatorios:", error);
      return [];
    }
  },

  addRelatorio: async function (relatorio) {
    return await apiPost("/relatorios", relatorio);
  },

  // === CALCULOS (local) ===
  calcularPontosDano: function (danoR1, danoR2) {
    if (!MATRIZ_DANO_OFICIAL[danoR1] || !MATRIZ_DANO_OFICIAL[danoR1][danoR2]) {
      throw new Error(
        "Combinacao de dano invalida: " + danoR1 + " vs " + danoR2
      );
    }
    return MATRIZ_DANO_OFICIAL[danoR1][danoR2];
  },

  // === LIMPAR DADOS ===
  clearAllData: async function () {
    if (
      confirm(
        "ATENCAO: Isso ira apagar TODOS os dados do sistema.  Deseja continuar? "
      )
    ) {
      try {
        await apiDelete("/clear-all");
        return true;
      } catch (error) {
        console.error("Erro ao limpar dados:", error);
        return false;
      }
    }
    return false;
  },
};

window.dataManager = dataManager;
window.MATRIZ_DANO_OFICIAL = MATRIZ_DANO_OFICIAL;
window.NIVEIS_DANO = NIVEIS_DANO;