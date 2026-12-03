const adminMiddleware = require('../../../middleware/admin');

function makeReq(role) {
  return { user: { role } };
}

function makeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('admin middleware', () => {
  test('admin role → calls next()', () => {
    const next = jest.fn();
    adminMiddleware(makeReq('admin'), makeRes(), next);
    expect(next).toHaveBeenCalled();
  });

  test('participant role → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    adminMiddleware(makeReq('participant'), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('organization role → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    adminMiddleware(makeReq('organization'), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('no user on req → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    adminMiddleware({ user: undefined }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
