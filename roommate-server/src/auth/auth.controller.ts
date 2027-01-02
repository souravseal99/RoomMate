import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { StatusCodes } from "http-status-codes";
import {
  clearRefreshTokenCookie,
  REFRESH_TOKEN_COOKIE_NAME,
  refreshTokenSetter,
} from "./refreshTokenSetter";
import { buildSessionMetadata } from "./deviceInfo";
import { TRUST_PROXY } from "@common/config";

export class AuthController {
  static async register(request: Request, response: Response) {
    const { name, email, password } = request.body;
    const sessionId = request.headers["x-session-id"] as string;

    if (!sessionId) {
      return response.status(StatusCodes.BAD_REQUEST).json({
        message: "Session ID required",
      });
    }

    const { status, data, message } = await AuthService.registerUser(
      name,
      email,
      password,
      sessionId,
      buildSessionMetadata(request, { trustProxy: TRUST_PROXY }),
    );

    const authData = data as {
      refreshToken?: string;
      rememberMe?: boolean;
      [key: string]: any;
    } | null;

    if (authData?.refreshToken) {
      refreshTokenSetter(
        response,
        authData.refreshToken,
        authData.rememberMe === true,
      );
      const { refreshToken: _rt, rememberMe: _rm, ...clientData } = authData;
      return response.status(status).json({
        message,
        data: clientData,
      });
    }

    return response.status(status).json({
      message,
      data,
    });
  }

  static async login(request: Request, response: Response) {
    const { email, password, rememberMe } = request.body;
    const sessionId = request.headers["x-session-id"] as string;

    if (!sessionId) {
      return response.status(StatusCodes.BAD_REQUEST).json({
        message: "Session ID required",
      });
    }

    const { status, data, message } = await AuthService.login(
      email,
      password,
      sessionId,
      rememberMe === true,
      buildSessionMetadata(request, { trustProxy: TRUST_PROXY }),
    );

    const authData = data as {
      refreshToken?: string;
      rememberMe?: boolean;
      [key: string]: any;
    } | null;

    if (authData?.refreshToken) {
      refreshTokenSetter(
        response,
        authData.refreshToken,
        authData.rememberMe === true,
      );
      const { refreshToken: _rt, rememberMe: _rm, ...clientData } = authData;
      return response.status(status).json({
        message,
        data: clientData,
      });
    }

    return response.status(status).json({
      message,
      data,
    });
  }

  static async refresh(request: Request, response: Response) {
    const sessionId = request.headers["x-session-id"] as string;
    const refreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE_NAME];

    if (!sessionId) {
      return response.status(StatusCodes.BAD_REQUEST).json({
        message: "Session ID required",
      });
    }

    if (!refreshToken) {
      return response.status(StatusCodes.UNAUTHORIZED).json({
        message: "Refresh token cookie missing",
      });
    }

    const { status, data, message } = await AuthService.refresh(
      refreshToken,
      sessionId,
    );

    if (status === StatusCodes.UNAUTHORIZED) {
      clearRefreshTokenCookie(response);
    }

    const authData = data as {
      refreshToken?: string;
      rememberMe?: boolean;
      [key: string]: any;
    } | null;

    if (authData?.refreshToken) {
      refreshTokenSetter(
        response,
        authData.refreshToken,
        authData.rememberMe === true,
      );
      const { refreshToken: _rt, rememberMe: _rm, ...clientData } = authData;
      return response.status(status).json({
        message,
        data: clientData,
      });
    }

    if (authData && "rememberMe" in authData) {
      const { rememberMe: _rm, ...clientData } = authData;
      return response.status(status).json({
        message,
        data: clientData,
      });
    }

    return response.status(status).json({
      message,
      data,
    });
  }

  static async logout(request: Request, response: Response) {
    const sessionId = request.headers["x-session-id"] as string;

    await AuthService.logout(sessionId);
    clearRefreshTokenCookie(response);

    return response.status(StatusCodes.OK).json({
      message: "Logged out successfully",
    });
  }

  static async changePassword(request: Request, response: Response) {
    const userId = request.user?.userId;
    const currentSessionId = request.headers["x-session-id"] as
      string | undefined;
    const { currentPassword, newPassword } = request.body;

    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({
        message: "Unauthorized",
      });
    }

    const { status, data, message } = await AuthService.changePassword(
      userId,
      currentPassword,
      newPassword,
      currentSessionId,
    );

    return response.status(status).json({
      message,
      data,
    });
  }

  static async getSessions(request: Request, response: Response) {
    const userId = request.user?.userId;
    const currentSessionId = request.headers["x-session-id"] as
      string | undefined;

    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({
        message: "Unauthorized",
      });
    }

    const { status, data, message } = await AuthService.getSessions(
      userId,
      currentSessionId,
    );

    return response.status(status).json({
      message,
      data,
    });
  }

  static async revokeSession(request: Request, response: Response) {
    const userId = request.user?.userId;
    const { sessionId } = request.params as { sessionId: string };

    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({
        message: "Unauthorized",
      });
    }

    const { status, data, message } = await AuthService.revokeSession(
      userId,
      sessionId,
    );

    return response.status(status).json({
      message,
      data,
    });
  }

  static async revokeOtherSessions(request: Request, response: Response) {
    const userId = request.user?.userId;
    const currentSessionId = request.headers["x-session-id"] as
      string | undefined;

    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({
        message: "Unauthorized",
      });
    }

    const { status, data, message } = await AuthService.revokeOtherSessions(
      userId,
      currentSessionId,
    );

    return response.status(status).json({
      message,
      data,
    });
  }
}
