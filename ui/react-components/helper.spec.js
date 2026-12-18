import {isAvailableForAppointments} from "./helper";
import {availableForAppointments} from "./constants";

const attr = (display, value = true, voided = false) => ({attributeType: {display}, value, voided});
const available = () => attr(availableForAppointments);

describe('isAvailableForAppointments', () => {
    describe('Happy Paths', () => {
        it('should be true when the available attribute is first', () => {
            expect(isAvailableForAppointments({attributes: [available(), attr('Other')]})).toBe(true);
        });

        it('should be true when the available attribute is not first', () => {
            expect(isAvailableForAppointments({attributes: [attr('X'), attr('Y'), available()]})).toBe(true);
        });

        it('should be true when retired is explicitly false', () => {
            expect(isAvailableForAppointments({retired: false, attributes: [available()]})).toBe(true);
        });
    });

    describe('Sad Paths', () => {
        it('should be false for a retired provider', () => {
            expect(isAvailableForAppointments({retired: true, attributes: [available()]})).toBe(false);
        });

        it('should be false when the available attribute is voided', () => {
            expect(isAvailableForAppointments({attributes: [attr(availableForAppointments, true, true)]})).toBe(false);
        });

        it('should be false when the available attribute value is falsy', () => {
            expect(isAvailableForAppointments({attributes: [attr(availableForAppointments, false)]})).toBe(false);
        });

        it('should be false when only other attributes exist', () => {
            expect(isAvailableForAppointments({attributes: [attr('Other'), attr('Another')]})).toBe(false);
        });

        it.each([['available for appointments'], ['Available For Appointments'], ['Available for appointments ']])(
            'should be false for a near-miss attributeType display %p', display => {
                expect(isAvailableForAppointments({attributes: [attr(display)]})).toBe(false);
            });
    });

    describe('Edge Cases', () => {
        it.each([[undefined], [null]])('should be false for provider %p', provider => {
            expect(isAvailableForAppointments(provider)).toBe(false);
        });

        it.each([[undefined], [null], [[]]])('should be false when attributes is %p', attributes => {
            expect(isAvailableForAppointments({attributes})).toBe(false);
        });

        it('should skip null and undefined attribute entries', () => {
            expect(isAvailableForAppointments({attributes: [null, undefined, available()]})).toBe(true);
            expect(isAvailableForAppointments({attributes: [null, undefined]})).toBe(false);
        });

        it('should be false for an attribute without an attributeType', () => {
            expect(isAvailableForAppointments({attributes: [{value: true, voided: false}]})).toBe(false);
        });
    });
});
