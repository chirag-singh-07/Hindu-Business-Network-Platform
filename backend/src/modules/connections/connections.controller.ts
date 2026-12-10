import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import type { Request } from "express";
import { AuthGuard } from "../identity/auth.guard";
import {
  ConnectionQueryDto,
  ConnectionRequestQueryDto,
  CreateConnectionRequestDto,
} from "./dto/connection.dto";
import { ConnectionsRoleGuard } from "./connections-role.guard";
import { ConnectionsService } from "./connections.service";

type AuthenticatedRequest = Request & { user: { id: string } };

@ApiTags("connections")
@ApiBearerAuth()
@UseGuards(AuthGuard, ConnectionsRoleGuard)
@Controller("connections")
export class ConnectionsController {
  constructor(
    @Inject(ConnectionsService)
    private readonly connections: ConnectionsService,
  ) {}

  @Get()
  @ApiQuery({ type: ConnectionQueryDto })
  @ApiOperation({
    summary: "List accepted connections for the signed-in member",
  })
  listConnections(
    @Req() request: AuthenticatedRequest,
    @Query() query: ConnectionQueryDto,
  ) {
    return this.connections.listConnections(request.user.id, query);
  }

  @Get("requests")
  @ApiQuery({ type: ConnectionRequestQueryDto })
  @ApiOperation({ summary: "List incoming or outgoing connection requests" })
  listRequests(
    @Req() request: AuthenticatedRequest,
    @Query() query: ConnectionRequestQueryDto,
  ) {
    return this.connections.listRequests(request.user.id, query);
  }

  @Post("requests")
  @ApiBody({ type: CreateConnectionRequestDto })
  @ApiOperation({ summary: "Request a connection with a visible member" })
  createRequest(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateConnectionRequestDto,
  ) {
    return this.connections.createRequest(request.user.id, body);
  }

  @Post(":connectionId/accept")
  @ApiOperation({ summary: "Accept an incoming connection request" })
  acceptRequest(
    @Req() request: AuthenticatedRequest,
    @Param("connectionId") connectionId: string,
  ) {
    return this.connections.acceptRequest(request.user.id, connectionId);
  }

  @Post(":connectionId/reject")
  @ApiOperation({ summary: "Reject an incoming connection request" })
  rejectRequest(
    @Req() request: AuthenticatedRequest,
    @Param("connectionId") connectionId: string,
  ) {
    return this.connections.rejectRequest(request.user.id, connectionId);
  }

  @Delete(":connectionId/request")
  @ApiOperation({ summary: "Withdraw an outgoing connection request" })
  withdrawRequest(
    @Req() request: AuthenticatedRequest,
    @Param("connectionId") connectionId: string,
  ) {
    return this.connections.withdrawRequest(request.user.id, connectionId);
  }

  @Delete(":connectionId")
  @ApiOperation({ summary: "Remove an accepted connection" })
  removeConnection(
    @Req() request: AuthenticatedRequest,
    @Param("connectionId") connectionId: string,
  ) {
    return this.connections.removeConnection(request.user.id, connectionId);
  }
}
