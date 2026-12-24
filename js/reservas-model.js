/* ==========================================================================
   RESERVAS-MODEL.JS — Hotel Oblívio
   Modelo Orientado a Objetos baseado em poo-reservas-hotel.js,
   integrado ao fluxo interativo de reservas da interface.
   ========================================================================== */

(function (global) {
  "use strict";

  class Hospede {
    constructor(nome, documento, email = "", telefone = "") {
      if (!nome?.trim() || !documento?.trim()) {
        throw new TypeError("Nome e documento são obrigatórios.");
      }
      this.nome = nome.trim();
      this.documento = documento.trim();
      this.email = email.trim();
      this.telefone = telefone.trim();
    }

    descrever() {
      return `${this.nome} — ${this.documento}`;
    }
  }

  class ReservaBase {
    constructor(codigo, hospede, entrada, saida, roomId, roomName, hospedes) {
      if (new.target === ReservaBase) {
        throw new TypeError("ReservaBase não pode ser instanciada diretamente.");
      }
      if (!(hospede instanceof Hospede)) {
        throw new TypeError("Informe um hóspede válido.");
      }
      if (!(entrada instanceof Date) || !(saida instanceof Date) || saida <= entrada) {
        throw new RangeError("A saída deve ser posterior à entrada.");
      }

      this.codigo = codigo;
      this.hospede = hospede;
      this.entrada = entrada;
      this.saida = saida;
      this.roomId = roomId;
      this.roomName = roomName;
      this.hospedes = hospedes;
      this.status = "PENDENTE";
    }

    calcularNoites() {
      const umDia = 86_400_000;
      return Math.max(1, Math.round((this.saida - this.entrada) / umDia));
    }

    calcularValor() {
      throw new Error("calcularValor() deve ser implementado pela subclasse.");
    }

    confirmar() {
      this.status = "CONFIRMADA";
    }

    cancelar() {
      this.status = "CANCELADA";
    }
  }

  class ReservaPadrao extends ReservaBase {
    constructor(codigo, hospede, entrada, saida, roomId, roomName, hospedes, diaria) {
      super(codigo, hospede, entrada, saida, roomId, roomName, hospedes);
      this.diaria = diaria;
    }

    calcularValor() {
      const noites = this.calcularNoites();
      return {
        tipo: "padrao",
        noites,
        valorAcomodacao: noites * this.diaria,
        valorBeneficios: 0,
        valor: noites * this.diaria
      };
    }
  }

  class ReservaPremium extends ReservaBase {
    constructor(codigo, hospede, entrada, saida, roomId, roomName, hospedes, diaria, beneficios) {
      super(codigo, hospede, entrada, saida, roomId, roomName, hospedes);
      this.diaria = diaria;
      this.beneficios = beneficios;
    }

    calcularValor() {
      const noites = this.calcularNoites();
      const valorAcomodacao = noites * this.diaria;
      const valorBeneficios = this.beneficios.reduce((sum, b) => sum + b.preco, 0);
      return {
        tipo: "premium",
        noites,
        valorAcomodacao,
        valorBeneficios,
        valor: valorAcomodacao + valorBeneficios
      };
    }
  }

  class FabricaReserva {
    static criar({ codigo, hospede, entrada, saida, roomId, roomName, hospedes, diaria, beneficios = [] }) {
      if (beneficios.length > 0) {
        return new ReservaPremium(codigo, hospede, entrada, saida, roomId, roomName, hospedes, diaria, beneficios);
      }
      return new ReservaPadrao(codigo, hospede, entrada, saida, roomId, roomName, hospedes, diaria);
    }
  }

  class GerenciadorReservas {
    #reservas = new Map();

    adicionar(reserva) {
      if (!(reserva instanceof ReservaBase)) {
        throw new TypeError("Somente reservas válidas podem ser adicionadas.");
      }
      reserva.confirmar();
      this.#reservas.set(reserva.codigo, reserva);
      return reserva;
    }

    listar() {
      return [...this.#reservas.values()];
    }

    consultar(codigo) {
      return this.#reservas.get(codigo) ?? null;
    }

    quantidade() {
      return this.#reservas.size;
    }
  }

  global.HotelDomain = {
    Hospede,
    ReservaBase,
    ReservaPadrao,
    ReservaPremium,
    FabricaReserva,
    GerenciadorReservas
  };
})(window);
