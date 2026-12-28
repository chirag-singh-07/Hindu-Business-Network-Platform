import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { EducationService } from '../../../src/modules/education/education.service';

describe('EducationService review and credit authority', () => {
  const member = new Types.ObjectId('650000000000000000000001');
  const staff = new Types.ObjectId('650000000000000000000002');
  const id = new Types.ObjectId('650000000000000000000003');
  const entries = { findOne: jest.fn(), create: jest.fn(), findOneAndUpdate: jest.fn(),
    find: jest.fn(), countDocuments: jest.fn(), aggregate: jest.fn() };
  const users = { exists: jest.fn() };
  const notices = { create: jest.fn() };
  const session = { withTransaction: jest.fn(async (fn: () => Promise<unknown>) => fn()), endSession: jest.fn() };
  const db = { startSession: jest.fn().mockResolvedValue(session) };
  const service = new EducationService(entries as never, users as never, notices as never, db as never);
  const dto = () => ({ clientId: 'a'.repeat(32), title: 'Business leadership course',
    courseDate: new Date().toISOString().slice(0, 10), hours: 3 });
  beforeEach(() => {
    jest.clearAllMocks();
    users.exists.mockResolvedValue(true);
    entries.findOne.mockResolvedValue(null);
    notices.create.mockResolvedValue([]);
  });
  it('creates a pending submission with no awarded credit', async () => {
    entries.create.mockImplementation(async (value) => ({ _id: id, ...value, createdAt: new Date() }));
    await expect(service.submit(String(member), dto())).resolves.toEqual(expect.objectContaining({ status: 'pending', hours: 3 }));
    expect(entries.create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: member, status: 'pending' }));
  });
  it('rejects a reused client key with different details', async () => {
    entries.findOne.mockResolvedValue({ ...dto(), title: 'Different course', courseDate: new Date(), hours: 3 });
    await expect(service.submit(String(member), dto())).rejects.toThrow(ConflictException);
    expect(entries.create).not.toHaveBeenCalled();
  });
  it('awards credits only from approved rows', async () => {
    entries.countDocuments.mockResolvedValueOnce(2).mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    entries.aggregate.mockResolvedValue([{ credits: 4 }]);
    await expect(service.progress(String(member))).resolves.toEqual(expect.objectContaining({ credits: 4, pending: 2, approved: 1 }));
    expect(entries.aggregate).toHaveBeenCalledWith([expect.objectContaining({ $match: { ownerId: member, status: 'approved' } }), expect.anything()]);
  });
  it('allows staff to reverse an approved credit only with a reason', async () => {
    await expect(service.review(String(staff), String(id), { status: 'rejected' })).rejects.toThrow(BadRequestException);
    entries.findOneAndUpdate.mockResolvedValue({ _id: id, ownerId: member, ...dto(),
      status: 'rejected', reviewedAt: new Date(), reviewReason: 'Duplicate attendance' });
    await service.review(String(staff), String(id), { status: 'rejected', reason: 'Duplicate attendance' });
    expect(entries.findOneAndUpdate).toHaveBeenCalledWith(expect.objectContaining({
      _id: id, status: { $in: ['pending', 'approved'] } }), expect.objectContaining({
      $set: expect.objectContaining({ status: 'rejected' }) }), expect.objectContaining({ session }));
    expect(notices.create).toHaveBeenCalledWith([expect.objectContaining({
      ownerId: member, relatedId: id, kind: 'education-rejected' })], { session });
  });
});
