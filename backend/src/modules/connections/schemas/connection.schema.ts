import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Types } from "mongoose";

export enum ConnectionStatus {
  Pending = "pending",
  Accepted = "accepted",
  Rejected = "rejected",
  Withdrawn = "withdrawn",
  Removed = "removed",
}

@Schema({ timestamps: true, collection: "connections", versionKey: false })
export class Connection {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  memberAId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  memberBId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  requestedById!: Types.ObjectId;

  @Prop({
    required: true,
    enum: ConnectionStatus,
    default: ConnectionStatus.Pending,
  })
  status!: ConnectionStatus;

  @Prop({ type: Date, required: true, default: Date.now })
  requestedAt!: Date;

  @Prop({ type: Date, default: null })
  respondedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ConnectionSchema = SchemaFactory.createForClass(Connection);
ConnectionSchema.index({ memberAId: 1, memberBId: 1 }, { unique: true });
ConnectionSchema.index({ memberAId: 1, status: 1, updatedAt: -1, _id: -1 });
ConnectionSchema.index({ memberBId: 1, status: 1, updatedAt: -1, _id: -1 });
