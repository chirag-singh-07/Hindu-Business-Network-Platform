import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ timestamps: true, collection: 'commerce_webhook_events', versionKey: false })
export class CommerceWebhookEvent {
  @Prop({ required: true, unique: true }) eventId!: string;
  @Prop({ required: true }) eventType!: string;
  @Prop({ required: true }) providerOrderId!: string;
}
export const CommerceWebhookEventSchema = SchemaFactory.createForClass(CommerceWebhookEvent);
