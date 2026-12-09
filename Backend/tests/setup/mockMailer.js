jest.mock('../../utils/mailer', () => ({
  sendEmail: jest.fn().mockResolvedValue({ messageId: 'test-mock' }),
}));
