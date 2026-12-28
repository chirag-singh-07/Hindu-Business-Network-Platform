import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BusinessLeadService } from '../../../src/modules/business-leads/business-lead.service';

describe('BusinessLeadService participant access and transitions', () => {
  const sender = new Types.ObjectId('650000000000000000000001');
  const recipient = new Types.ObjectId('650000000000000000000002');
  const leadId = new Types.ObjectId('650000000000000000000003');
  const row = { _id: leadId, senderId: sender, recipientId: recipient, title: 'Packaging opportunity',
    summary: 'A local retailer needs packaging this quarter.', clientId: 'a'.repeat(32), status: 'sent',
    history: [{ status: 'sent', at: new Date(), actorId: sender }], createdAt: new Date(), updatedAt: new Date() };
  const leads = { exists: jest.fn(), create: jest.fn(), findOne: jest.fn(), findOneAndUpdate: jest.fn(), countDocuments: jest.fn() };
  const users = { exists: jest.fn() };
  const connections = { exists: jest.fn() };
  const blocks = { exists: jest.fn() };
  const service = new BusinessLeadService(leads as never, users as never, connections as never, blocks as never);
  beforeEach(() => { jest.clearAllMocks(); users.exists.mockResolvedValue(true); connections.exists.mockResolvedValue(true);
    blocks.exists.mockResolvedValue(false); leads.exists.mockResolvedValue(false); leads.findOne.mockResolvedValue(row); });

  it('requires an accepted, unblocked connection', async () => {
    leads.findOne.mockResolvedValue(null);
    connections.exists.mockResolvedValue(false);
    await expect(service.create(sender.toString(), { recipientId: recipient.toString(), clientId: row.clientId, title: row.title, summary: row.summary }))
      .rejects.toThrow(NotFoundException);
    expect(leads.create).not.toHaveBeenCalled();
  });
  it('rejects contact details in lead summaries', async () => {
    leads.findOne.mockResolvedValue(null);
    await expect(service.create(sender.toString(), { recipientId: recipient.toString(), clientId: row.clientId, title: row.title,
      summary: 'Please call the buyer on 9876543210 for this lead.' })).rejects.toThrow(BadRequestException);
    expect(leads.create).not.toHaveBeenCalled();
  });
  it('replays an identical request ID without creating another lead', async () => {
    await expect(service.create(sender.toString(), { recipientId: recipient.toString(), clientId: row.clientId,
      title: row.title, summary: row.summary })).resolves.toMatchObject({ id: leadId.toString() });
    expect(leads.create).not.toHaveBeenCalled();
  });
  it('does not reveal a lead to an unrelated member', async () => {
    leads.findOne.mockResolvedValue(null);
    await expect(service.one(new Types.ObjectId().toString(), leadId.toString())).rejects.toThrow(NotFoundException);
    expect(leads.findOne).toHaveBeenCalledWith({ _id: leadId, $or: [
      { senderId: expect.any(Types.ObjectId) }, { recipientId: expect.any(Types.ObjectId) },
    ] });
  });
  it('allows only the recipient to accept and uses an atomic status precondition', async () => {
    await expect(service.change(sender.toString(), leadId.toString(), { status: 'accepted' })).rejects.toThrow(ForbiddenException);
    leads.findOneAndUpdate.mockResolvedValue({ ...row, status: 'accepted' });
    await service.change(recipient.toString(), leadId.toString(), { status: 'accepted' });
    expect(leads.findOneAndUpdate).toHaveBeenCalledWith({ _id: leadId, status: 'sent' },
      expect.objectContaining({ $set: { status: 'accepted' }, $push: expect.any(Object) }),
      { returnDocument: 'after', runValidators: true });
  });
  it('rejects stale or invalid transitions', async () => {
    await expect(service.change(recipient.toString(), leadId.toString(), { status: 'won' })).rejects.toThrow(ConflictException);
    leads.findOneAndUpdate.mockResolvedValue(null);
    await expect(service.change(recipient.toString(), leadId.toString(), { status: 'accepted' })).rejects.toThrow(ConflictException);
  });
  it('counts only the current member’s sent and received records', async () => {
    leads.countDocuments.mockResolvedValueOnce(3).mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    await expect(service.stats(sender.toString())).resolves.toEqual({ sent: 3, received: 2, wonReported: 1 });
    expect(leads.countDocuments).toHaveBeenNthCalledWith(3, { recipientId: sender, status: 'won' });
  });
  it('records a staff review without rewriting the member-reported outcome', async () => {
    leads.findOneAndUpdate.mockResolvedValue({ ...row, staffFlagged: true });
    await service.review(sender.toString(), leadId.toString(), { flagged: true, reason: 'Needs a follow-up review' });
    expect(leads.findOneAndUpdate).toHaveBeenCalledWith({ _id: leadId },
      { $set: { staffFlagged: true, staffReason: 'Needs a follow-up review', staffReviewedBy: sender,
        staffReviewedAt: expect.any(Date) } }, { returnDocument: 'after', runValidators: true });
  });
});
