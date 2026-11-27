
import { describe, test, expect, jest, afterEach } from "@jest/globals";
import { Request, Response } from "express";

import { Incident } from "../models/incident.model";
import { updateIncidentStatus } from "../services/incident.service";
import { canChangeStatus } from "../middleware/status.middleware";
import { updateIncidentStatusController } from "../controllers/incident.controller";

describe("Feature 3 - Actualizar estados", () => {

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ==========================================
  // CP-01: HAPPY PATH
  // ==========================================

  test("CP-01: cambiar de pendiente a en_proceso", async () => {

    jest.spyOn(Incident, "findById").mockResolvedValue({
      status: "pendiente"
    } as any);

    jest.spyOn(Incident, "findOneAndUpdate").mockResolvedValue({
      status: "en_proceso"
    } as any);

    const resultado = await updateIncidentStatus(
      "id-prueba",
      "en_proceso"
    );

    expect(resultado?.status).toBe("en_proceso");

    expect(Incident.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: "id-prueba",
        status: "pendiente"
      },
      {
        $set: { status: "en_proceso" }
      },
      {
        new: true,
        runValidators: true
      }
    );

  });

  // ==========================================
  // CP-02: ERROR CASE
  // ==========================================

  test("CP-02: reportante sin permisos", async () => {

    const req = {
      params: {
        id: "507f1f77bcf86cd799439011"
      }
    } as unknown as Request;

    const res = {
      locals: {
        userId: "usuario-reportante",
        userRole: "reportante"
      },
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn();

    jest.spyOn(Incident, "findById").mockResolvedValue({
      status: "pendiente",
      assignedTo: null
    } as any);

    await canChangeStatus(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);

    expect(res.json).toHaveBeenCalledWith({
      message: "No tienes permiso para cambiar esta incidencia"
    });

    expect(next).not.toHaveBeenCalled();

  });

  // ==========================================
  // CP-03: ERROR CASE
  // ==========================================

  test("CP-03: transicion prohibida", async () => {

    const req = {
      params: {
        id: "507f1f77bcf86cd799439011"
      },
      body: {
        status: "resuelta"
      }
    } as unknown as Request;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    jest.spyOn(Incident, "findById").mockResolvedValue({
      status: "pendiente"
    } as any);

    const actualizar = jest.spyOn(
      Incident,
      "findOneAndUpdate"
    ).mockResolvedValue(null as any);

    jest.spyOn(console, "error").mockImplementation(() => {});

    await updateIncidentStatusController(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: "La transición de estado no está permitida"
    });

    expect(actualizar).not.toHaveBeenCalled();

  });

  // ==========================================
  // CP-04: EDGE CASE
  // ==========================================

  test("CP-04: tecnico sin incidencia asignada", async () => {

    const req = {
      params: {
        id: "507f1f77bcf86cd799439011"
      },
      body: {
        status: "en_proceso"
      }
    } as unknown as Request;

    const res = {
      locals: {
        userId: "507f1f77bcf86cd799439012",
        userRole: "mantenimiento"
      },
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    const next = jest.fn();

    jest.spyOn(Incident, "findById").mockResolvedValue({
      status: "pendiente",
      assignedTo: null
    } as any);

    await canChangeStatus(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);

    expect(res.json).toHaveBeenCalledWith({
      message: "No tienes permiso para cambiar esta incidencia"
    });

    expect(next).not.toHaveBeenCalled();

  });

  // ==========================================
  // CP-05: EDGE CASE
  // ==========================================

  test("CP-05: incidencia ya resuelta", async () => {

    // Simular una solicitud de cambio de estado
    const req = {
      params: {
        id: "507f1f77bcf86cd799439011"
      },
      body: {
        status: "en_proceso"
      }
    } as unknown as Request;

    const res = {
      locals: {
        userRole: "administrador"
      },
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    } as unknown as Response;

    // Simular una incidencia ya resuelta
    jest.spyOn(Incident, "findById").mockResolvedValue({
      status: "resuelta"
    } as any);

    const actualizar = jest.spyOn(
      Incident,
      "findOneAndUpdate"
    ).mockResolvedValue(null as any);

    jest.spyOn(console, "error").mockImplementation(() => {});

    // Ejecutar el controlador
    await updateIncidentStatusController(req, res);

    // Comprobar que se rechaza el cambio
    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: "La transición de estado no está permitida"
    });

    // Comprobar que no se realiza la actualizacion
    expect(actualizar).not.toHaveBeenCalled();

  });

});
