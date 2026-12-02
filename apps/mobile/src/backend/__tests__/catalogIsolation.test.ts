describe('local catalogue dependency boundary', () => {
  it('loads the local adapter without loading demo repository or data', () => {
    jest.isolateModules(() => {
      jest.doMock('@/src/backend/demoRepository', () => {
        throw new Error('The local adapter must not load the demo repository');
      });
      jest.doMock('@/src/backend/demoData', () => {
        throw new Error('The local adapter must not load demo fixtures');
      });
      const local = jest.requireActual<typeof import('@/src/backend/localSupabaseRepository')>('@/src/backend/localSupabaseRepository');
      expect(local.LocalSupabaseBackendRepository).toBeDefined();
    });
    jest.dontMock('@/src/backend/demoRepository');
    jest.dontMock('@/src/backend/demoData');
  });

  it('preserves the existing local preference key and page size', () => {
    const constants = jest.requireActual<typeof import('@/src/backend/catalogConstants')>('@/src/backend/catalogConstants');
    expect(constants.SELECTED_CAMPUS_KEY).toBe('chapchap.backend.selected-campus.v1');
    expect(constants.DEFAULT_DISCOVERY_PAGE_SIZE).toBe(20);
  });
});
