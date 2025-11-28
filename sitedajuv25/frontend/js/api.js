// ============================================
// ARQUIVO: api.js - Cliente API REST
// Comunicação com o backend FastAPI
// ============================================
var API_BASE_URL = window.location.origin;

async function apiGet(endpoint) {
  try {
    var response = await fetch(API_BASE_URL + endpoint, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + getToken(),
      },
    });

    if (!response.ok) {
      var error = await response.json().catch(function () {
        return { detail: "Erro na requisicao" };
      });
      throw new Error(error.detail || "Erro " + response.status);
    }

    return await response.json();
  } catch (error) {
    console.error("GET " + endpoint + ":", error);
    throw error;
  }
}

async function apiPost(endpoint, data) {
  try {
    var response = await fetch(API_BASE_URL + endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + getToken(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      var error = await response.json().catch(function () {
        return { detail: "Erro na requisicao" };
      });
      throw new Error(error.detail || "Erro " + response.status);
    }

    return await response.json();
  } catch (error) {
    console.error("POST " + endpoint + ":", error);
    throw error;
  }
}

async function apiPut(endpoint, data) {
  try {
    var response = await fetch(API_BASE_URL + endpoint, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + getToken(),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      var error = await response.json().catch(function () {
        return { detail: "Erro na requisicao" };
      });
      throw new Error(error.detail || "Erro " + response.status);
    }

    return await response.json();
  } catch (error) {
    console.error("PUT " + endpoint + ":", error);
    throw error;
  }
}

async function apiDelete(endpoint) {
  try {
    var response = await fetch(API_BASE_URL + endpoint, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + getToken(),
      },
    });

    if (!response.ok) {
      var error = await response.json().catch(function () {
        return { detail: "Erro na requisicao" };
      });
      throw new Error(error.detail || "Erro " + response.status);
    }

    return await response.json();
  } catch (error) {
    console.error("DELETE " + endpoint + ":", error);
    throw error;
  }
}

function getToken() {
  return localStorage.getItem("trif_auth_token") || "";
}

window.apiGet = apiGet;
window.apiPost = apiPost;
window.apiPut = apiPut;
window.apiDelete = apiDelete;
window.API_BASE_URL = API_BASE_URL;
