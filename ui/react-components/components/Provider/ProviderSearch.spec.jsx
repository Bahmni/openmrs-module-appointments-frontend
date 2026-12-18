import '@testing-library/jest-dom/extend-expect';
import {fireEvent, waitForElement, wait} from "@testing-library/react";
import ProviderSearch, {createDropdownOptions} from "./ProviderSearch.jsx";
import {availableForAppointments} from "../../constants";
import React from "react";
import {renderWithReactIntl} from '../../utils/TestUtil';

jest.mock('../../api/providerApi');
jest.mock('../../utils/CookieUtil');
const providerApi = require('../../api/__mocks__/providerApi');
let getAllProviders;

const attr = (display, value = true, voided = false) => ({
    attributeType: {display}, value, voided
});
const provider = (uuid, name, attributes) => ({uuid, person: {display: name}, attributes});
const available = () => attr(availableForAppointments);

describe('Provider Search', () => {
    beforeEach(() => {
        getAllProviders = jest.spyOn(providerApi, 'getAllProviders');
    });
    afterEach(() => {
        getAllProviders.mockRestore();
    });


    it('should display given selected providers in the tags', async () => {
        const selectedProviders = [{
            comments: null, label: "Name 1", response: "ACCEPTED", value: "8e459c7d-20e0-11e7-a53f-000c29e530d1"
        }, {
            comments: null, label: "Name 2", response: "ACCEPTED", value: "8e459c7d-20e0-11e7-a53f-000c29e530d2"
        }, {
            comments: null, label: "Name 3", response: "ACCEPTED", value: "8e459c7d-20e0-11e7-a53f-000c29e530d3"
        }];
        const {getByText} = renderWithReactIntl(
            <ProviderSearch onChange={jest.fn()} maxAppointmentProvidersAllowed = {1}
                            selectedProviders={selectedProviders} onProviderRemove={jest.fn()}/>);
        getByText("Name 1");
        getByText("Name 2");
        getByText("Name 3");
    });

    it('should call onChange when any provider is selected from dropdown', async () => {
        const provider = "Provider One";
        const onChangeSpy = jest.fn();
        const {container, getByText} = renderWithReactIntl(
          <ProviderSearch onChange={onChangeSpy} />);
        const inputBox = container.querySelector('.bx--text-input');
        fireEvent.change(inputBox, {target: {value: "One"}});
        await waitForElement(() => (container.querySelector('.bx--list-box__menu')));
        const selectedProvider = getByText(provider);
        fireEvent.click(selectedProvider);
        expect(onChangeSpy).toHaveBeenCalledTimes(1);
    });

    it('should render only providers with response as Accepted', async () => {
        const selectedProviders = [{
            comments: null, label: "Name 1", response: "ACCEPTED", value: "8e459c7d-20e0-11e7-a53f-000c29e530d1"
        },{
            comments: null, label: "Name 3", response: "CANCELLED", value: "8e459c7d-20e0-11e7-a53f-000c29e530d3"
        }];
        const onChangeSpy = jest.fn();
        const {queryByText, getByText} = renderWithReactIntl(
            <ProviderSearch onChange={onChangeSpy} maxAppointmentProvidersAllowed = {5}
                            selectedProviders={selectedProviders} onProviderRemove={jest.fn()}/>);
        getByText("Name 1");
        expect(queryByText("Name 3")).toBeNull();
    });

    it('should list every available provider when the available attribute is not the first attribute', async () => {
        const names = ['Dr Frank', 'Dr Bob', 'Dr Carol', 'Dr dave', 'Dr Eve', 'Dr alice', 'Dr Grace'];
        const providers = [
            ...names.map((name, i) => provider('u' + i, name, [attr('X'), attr('Y'), available()])),
            provider('v1', 'Dr Voided', [attr('X'), attr(availableForAppointments, true, true)]),
            provider('v2', 'Dr False', [attr('X'), attr(availableForAppointments, false)]),
            provider('v3', 'Dr Other', [attr('X'), attr('Y')]),
            provider('v4', 'Dr None', [])
        ];
        // the module ProviderSearch imports (not the __mocks__ file instance used by the spy above)
        const componentProviderApi = jest.spyOn(require('../../api/providerApi'), 'getAllProviders')
            .mockResolvedValue(providers);
        const {getByRole, getByText, queryByText} = renderWithReactIntl(<ProviderSearch onChange={jest.fn()}/>);

        try {
            await wait(() => expect(componentProviderApi).toHaveBeenCalled());
            fireEvent.change(getByRole('combobox'), {target: {value: 'Dr'}});
            await waitForElement(() => getByText(names[0]));

            names.forEach(name => getByText(name));
            ['Dr Voided', 'Dr False', 'Dr Other', 'Dr None'].forEach(name => expect(queryByText(name)).toBeNull());
        } finally {
            componentProviderApi.mockRestore();
        }
    });
});

describe('createDropdownOptions', () => {
    describe('Happy Paths', () => {
        it('should include provider when the attribute is first', () => {
            const options = createDropdownOptions([provider('u1', 'Alice', [available(), attr('Other')])]);

            expect(options).toEqual([{value: 'u1', label: 'Alice', comments: null, response: 'ACCEPTED'}]);
        });

        it('should include provider when the attribute is not first', () => {
            const options = createDropdownOptions([provider('u1', 'Alice', [attr('Other'), available()])]);

            expect(options.map(o => o.value)).toEqual(['u1']);
        });

        it('should include provider with multiple attributes where one is available', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [attr('A'), attr('B'), attr('C'), available(), attr('D')])
            ]);

            expect(options).toHaveLength(1);
        });

        it('should show all 6+ available providers having several attributes each', () => {
            const providers = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, i) =>
                provider('u' + i, name, [attr('X'), attr('Y'), available()]));

            expect(createDropdownOptions(providers)).toHaveLength(7);
        });

        it('should sort alphabetically ignoring case', () => {
            const providers = [
                provider('u1', 'charlie', [available()]),
                provider('u2', 'Alice', [available()]),
                provider('u3', 'bob', [available()])
            ];

            expect(createDropdownOptions(providers).map(o => o.label)).toEqual(['Alice', 'bob', 'charlie']);
        });

        it('should map uuid to value and person display to label', () => {
            const [option] = createDropdownOptions([provider('uuid-1', 'Dr. Who', [available()])]);

            expect(option.value).toBe('uuid-1');
            expect(option.label).toBe('Dr. Who');
            expect(option.comments).toBeNull();
            expect(option.response).toBe('ACCEPTED');
        });
    });

    describe('Sad Paths', () => {
        it('should exclude provider when the attribute is voided', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [attr(availableForAppointments, true, true)])
            ]);

            expect(options).toEqual([]);
        });

        it('should exclude provider when the attribute value is false', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [attr('Other'), attr(availableForAppointments, false)])
            ]);

            expect(options).toEqual([]);
        });

        it('should exclude providers with no attributes', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', []),
                provider('u2', 'Bob', undefined)
            ]);

            expect(options).toEqual([]);
        });

        it('should skip null or undefined entries in the attributes array', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [null, undefined, available()]),
                provider('u2', 'Bob', [null, undefined])
            ]);

            expect(options.map(o => o.label)).toEqual(['Alice']);
        });

        it('should skip a provider that has no person or person display instead of throwing', () => {
            const noPerson = {uuid: 'u1', attributes: [available()]};
            const noDisplay = {uuid: 'u2', person: {}, attributes: [available()]};

            const options = createDropdownOptions([noPerson, noDisplay, provider('u3', 'Alice', [available()])]);

            expect(options.map(o => o.label)).toEqual(['Alice']);
        });

        it('should exclude retired provider even when available attribute is set', () => {
            const retired = {...provider('u1', 'Alice', [available()]), retired: true};

            expect(createDropdownOptions([retired])).toEqual([]);
        });

        it('should exclude provider that has other attributes but not the available one', () => {
            const options = createDropdownOptions([provider('u1', 'Alice', [attr('Other'), attr('Another')])]);

            expect(options).toEqual([]);
        });
    });

    describe('Edge Cases', () => {
        it.each([[undefined], [null], [[]]])('should return an empty list for results %p', results => {
            expect(createDropdownOptions(results)).toEqual([]);
        });

        it.each([['available for appointments'], ['Available For Appointments'], ['Available for appointments ']])(
            'should exclude a near-miss attributeType display %p', display => {
                expect(createDropdownOptions([provider('u1', 'Alice', [attr(display)])])).toEqual([]);
            });

        it('should return a single option when the same provider uuid appears more than once', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [available()]),
                provider('u1', 'Alice', [available()])
            ]);

            expect(options.map(o => o.value)).toEqual(['u1']);
        });

        it('should not throw for an attribute without an attributeType', () => {
            const options = createDropdownOptions([
                provider('u1', 'Alice', [{value: true, voided: false}, available()])
            ]);

            expect(options.map(o => o.value)).toEqual(['u1']);
        });
    });
});
