import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/sites');
	const sites = await response.json();

	return {
		sites
	};
};
