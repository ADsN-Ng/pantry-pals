import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { createDemoStore } from '../data/demoStore';
import { setStoreForTests } from '../data';

async function openSeedList() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole('link', { name: /open list/i }));
  await screen.findByText('Bananas');
}

function swipe(element: HTMLElement, dx: number) {
  fireEvent.pointerDown(element, { clientX: 200, clientY: 10, button: 0, pointerId: 1 });
  fireEvent.pointerMove(element, { clientX: 200 + dx / 2, clientY: 12, pointerId: 1 });
  fireEvent.pointerMove(element, { clientX: 200 + dx, clientY: 12, pointerId: 1 });
  fireEvent.pointerUp(element, { clientX: 200 + dx, clientY: 12, pointerId: 1 });
}

function rowFor(name: string): HTMLElement {
  const row = screen.getByText(name).closest('[data-testid^="item-"]');
  if (!row) throw new Error(`No row for ${name}`);
  return row as HTMLElement;
}

describe('swipe gestures and undo', () => {
  beforeEach(() => {
    localStorage.clear();
    setStoreForTests(createDemoStore());
  });

  it('swipe right ticks an item and undo puts it back', async () => {
    await openSeedList();
    swipe(rowFor('Bananas'), 120);

    expect(
      await screen.findByRole('button', { name: /mark bananas as needed/i }),
    ).toBeInTheDocument();
    const status = screen
      .getAllByRole('status')
      .find((el) => /ticked off bananas/i.test(el.textContent ?? ''));
    expect(status).toBeTruthy();

    await userEvent.click(within(status!).getByRole('button', { name: /undo/i }));
    expect(await screen.findByRole('button', { name: /tick off bananas/i })).toBeInTheDocument();
  });

  it('a short swipe does nothing', async () => {
    await openSeedList();
    swipe(rowFor('Bananas'), 40);
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole('button', { name: /tick off bananas/i })).toBeInTheDocument();
  });

  it('swipe left removes an item and undo restores it', async () => {
    await openSeedList();
    swipe(rowFor('Bananas'), -120);
    await waitFor(() => expect(screen.queryByText('Bananas')).not.toBeInTheDocument());

    await userEvent.click(await screen.findByRole('button', { name: /undo/i }));
    expect(await screen.findByText('Bananas')).toBeInTheDocument();
  });

  it('the delete button removes without a confirm dialog', async () => {
    await openSeedList();
    await userEvent.click(screen.getByRole('button', { name: /delete oat milk/i }));
    await waitFor(() => expect(screen.queryByText('Oat milk')).not.toBeInTheDocument());
    expect(screen.getByText(/removed oat milk/i)).toBeInTheDocument();
  });
});
