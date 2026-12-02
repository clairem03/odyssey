const orgMiddleware = require('../../../middleware/organization');

function makeReq(role) {
  return { user: { role } };
}

function makeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('organization middleware', () => {
  test('organization role → calls next()', () => {
    const next = jest.fn();
    orgMiddleware(makeReq('organization'), makeRes(), next);
    expect(next).toHaveBeenCalled();
  });

  test('participant role → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    orgMiddleware(makeReq('participant'), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('admin role → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    orgMiddleware(makeReq('admin'), res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('no user on req → 403', () => {
    const next = jest.fn();
    const res = makeRes();
    orgMiddleware({ user: undefined }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
